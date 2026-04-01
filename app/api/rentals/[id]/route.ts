import { NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { carRentals } from '@/db/schema';
import { requireAuth } from '@/lib/api/guards';
import { hasCarRentalOverlap } from '@/lib/queries/overlaps';

const patchSchema = z.object({
	carId: z.string().uuid().optional(),
	guestName: z.string().min(1).optional(),
	guestEmail: z.string().email().nullable().optional(),
	startAt: z.string().datetime().optional(),
	endAt: z.string().datetime().optional(),
	status: z
		.enum(['pending', 'active', 'completed', 'cancelled'])
		.optional(),
	totalAmount: z.union([z.string(), z.number()]).optional(),
});

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const { id } = await ctx.params;
	const [row] = await db
		.select()
		.from(carRentals)
		.where(eq(carRentals.id, id))
		.limit(1);
	if (!row)
		return NextResponse.json(
			{ error: 'Not found' },
			{ status: 404 },
		);
	return NextResponse.json({ rental: row });
}

export async function PATCH(req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const { id } = await ctx.params;
	const [existing] = await db
		.select()
		.from(carRentals)
		.where(eq(carRentals.id, id))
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
	const carId = b.carId ?? existing.carId;
	const startAt = b.startAt
		? new Date(b.startAt)
		: existing.startAt;
	const endAt = b.endAt
		? new Date(b.endAt)
		: existing.endAt;
	if (endAt <= startAt) {
		return NextResponse.json(
			{ error: 'Invalid date range' },
			{ status: 400 },
		);
	}
	const nextStatus = b.status ?? existing.status;
	const datesChanged = Boolean(
		b.startAt || b.endAt || b.carId,
	);
	if (datesChanged && nextStatus !== 'cancelled') {
		const overlap = await hasCarRentalOverlap(
			carId,
			startAt,
			endAt,
			id,
		);
		if (overlap) {
			return NextResponse.json(
				{ error: 'Vehicle not available for these dates' },
				{ status: 409 },
			);
		}
	}

	const [row] = await db
		.update(carRentals)
		.set({
			carId,
			guestName: b.guestName ?? existing.guestName,
			guestEmail:
				b.guestEmail !== undefined
					? b.guestEmail
					: existing.guestEmail,
			startAt,
			endAt,
			status: nextStatus,
			totalAmount:
				b.totalAmount !== undefined
					? String(b.totalAmount)
					: existing.totalAmount,
		})
		.where(eq(carRentals.id, id))
		.returning();
	return NextResponse.json({ rental: row });
}

export async function DELETE(_req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const { id } = await ctx.params;
	const [row] = await db
		.delete(carRentals)
		.where(eq(carRentals.id, id))
		.returning();
	if (!row)
		return NextResponse.json(
			{ error: 'Not found' },
			{ status: 404 },
		);
	return NextResponse.json({ ok: true });
}
