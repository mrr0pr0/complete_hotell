import { NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { spaAppointments } from '@/db/schema';
import { requireAuth } from '@/lib/api/guards';
import { hasSpaOverlap } from '@/lib/queries/overlaps';

const patchSchema = z.object({
	guestName: z.string().min(1).optional(),
	service: z.string().min(1).optional(),
	staffId: z.string().uuid().nullable().optional(),
	startAt: z.string().datetime().optional(),
	durationMinutes: z.number().int().positive().optional(),
	status: z
		.enum([
			'scheduled',
			'in_progress',
			'completed',
			'cancelled',
			'no_show',
		])
		.optional(),
	notes: z.string().nullable().optional(),
});

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const { id } = await ctx.params;
	const [row] = await db
		.select()
		.from(spaAppointments)
		.where(eq(spaAppointments.id, id))
		.limit(1);
	if (!row)
		return NextResponse.json(
			{ error: 'Not found' },
			{ status: 404 },
		);
	return NextResponse.json({ appointment: row });
}

export async function PATCH(req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const { id } = await ctx.params;
	const [existing] = await db
		.select()
		.from(spaAppointments)
		.where(eq(spaAppointments.id, id))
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
	const startAt = b.startAt
		? new Date(b.startAt)
		: existing.startAt;
	const duration =
		b.durationMinutes ?? existing.durationMinutes;
	const endAt = new Date(
		startAt.getTime() + duration * 60000,
	);
	const nextStatus = b.status ?? existing.status;
	const timeChanged = Boolean(
		b.startAt || b.durationMinutes,
	);
	if (timeChanged && nextStatus !== 'cancelled') {
		const overlap = await hasSpaOverlap(startAt, endAt, id);
		if (overlap) {
			return NextResponse.json(
				{
					error:
						'Spa slot overlaps an existing appointment',
				},
				{ status: 409 },
			);
		}
	}

	const [row] = await db
		.update(spaAppointments)
		.set({
			guestName: b.guestName ?? existing.guestName,
			service: b.service ?? existing.service,
			staffId:
				b.staffId !== undefined
					? b.staffId
					: existing.staffId,
			startAt,
			durationMinutes: duration,
			status: nextStatus,
			notes:
				b.notes !== undefined ? b.notes : existing.notes,
		})
		.where(eq(spaAppointments.id, id))
		.returning();
	return NextResponse.json({ appointment: row });
}

export async function DELETE(_req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const { id } = await ctx.params;
	const [row] = await db
		.delete(spaAppointments)
		.where(eq(spaAppointments.id, id))
		.returning();
	if (!row)
		return NextResponse.json(
			{ error: 'Not found' },
			{ status: 404 },
		);
	return NextResponse.json({ ok: true });
}
