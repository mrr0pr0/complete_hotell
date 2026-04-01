import { NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { tableReservations } from '@/db/schema';
import { requireAuth } from '@/lib/api/guards';
import { hasTableOverlap } from '@/lib/queries/overlaps';

const patchSchema = z.object({
	tableId: z.string().uuid().optional(),
	guestName: z.string().min(1).optional(),
	partySize: z.number().int().positive().optional(),
	startAt: z.string().datetime().optional(),
	endAt: z.string().datetime().optional(),
	status: z
		.enum([
			'pending',
			'confirmed',
			'seated',
			'completed',
			'cancelled',
		])
		.optional(),
	orderNotes: z.string().nullable().optional(),
	orderSummary: z
		.record(z.string(), z.unknown())
		.optional(),
});

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const { id } = await ctx.params;
	const [row] = await db
		.select()
		.from(tableReservations)
		.where(eq(tableReservations.id, id))
		.limit(1);
	if (!row)
		return NextResponse.json(
			{ error: 'Not found' },
			{ status: 404 },
		);
	return NextResponse.json({ reservation: row });
}

export async function PATCH(req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const { id } = await ctx.params;
	const [existing] = await db
		.select()
		.from(tableReservations)
		.where(eq(tableReservations.id, id))
		.limit(1);
	if (!existing)
		return NextResponse.json(
			{ error: 'Not found' },
			{ status: 404 },
		);

	const json = await req.json().catch(() => null);
	const parsed = patchSchema.safeParse(json);
	if (!parsed.success) {
		return NextResponse.json(
			{ error: parsed.error.flatten() },
			{ status: 400 },
		);
	}
	const b = parsed.data;
	const tableId = b.tableId ?? existing.tableId;
	const startAt = b.startAt
		? new Date(b.startAt)
		: existing.startAt;
	const endAt = b.endAt
		? new Date(b.endAt)
		: existing.endAt;
	if (endAt <= startAt) {
		return NextResponse.json(
			{ error: 'Invalid time range' },
			{ status: 400 },
		);
	}
	const nextStatus = b.status ?? existing.status;
	const datesChanged = Boolean(
		b.startAt || b.endAt || b.tableId,
	);
	if (datesChanged && nextStatus !== 'cancelled') {
		const overlap = await hasTableOverlap(
			tableId,
			startAt,
			endAt,
			id,
		);
		if (overlap) {
			return NextResponse.json(
				{ error: 'Table not available for this time' },
				{ status: 409 },
			);
		}
	}

	const [row] = await db
		.update(tableReservations)
		.set({
			tableId,
			guestName: b.guestName ?? existing.guestName,
			partySize: b.partySize ?? existing.partySize,
			startAt,
			endAt,
			status: nextStatus,
			orderNotes:
				b.orderNotes !== undefined
					? b.orderNotes
					: existing.orderNotes,
			orderSummary:
				b.orderSummary !== undefined
					? b.orderSummary
					: existing.orderSummary,
		})
		.where(eq(tableReservations.id, id))
		.returning();
	return NextResponse.json({ reservation: row });
}

export async function DELETE(_req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const { id } = await ctx.params;
	const [row] = await db
		.delete(tableReservations)
		.where(eq(tableReservations.id, id))
		.returning();
	if (!row)
		return NextResponse.json(
			{ error: 'Not found' },
			{ status: 404 },
		);
	return NextResponse.json({ ok: true });
}
