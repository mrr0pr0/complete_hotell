import { NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { eventBookings, wineEvents } from '@/db/schema';
import { requireAuth } from '@/lib/api/guards';

const patchSchema = z.object({
	wineEventId: z.string().uuid().optional(),
	guestName: z.string().min(1).optional(),
	partySize: z.number().int().positive().optional(),
	status: z
		.enum(['pending', 'confirmed', 'attended', 'cancelled'])
		.optional(),
});

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const { id } = await ctx.params;
	const [row] = await db
		.select({
			booking: eventBookings,
			event: wineEvents,
		})
		.from(eventBookings)
		.innerJoin(
			wineEvents,
			eq(eventBookings.wineEventId, wineEvents.id),
		)
		.where(eq(eventBookings.id, id))
		.limit(1);
	if (!row)
		return NextResponse.json(
			{ error: 'Not found' },
			{ status: 404 },
		);
	return NextResponse.json(row);
}

export async function PATCH(req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const { id } = await ctx.params;
	const [existing] = await db
		.select()
		.from(eventBookings)
		.where(eq(eventBookings.id, id))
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
	if (b.wineEventId) {
		const [ev] = await db
			.select()
			.from(wineEvents)
			.where(eq(wineEvents.id, b.wineEventId))
			.limit(1);
		if (!ev)
			return NextResponse.json(
				{ error: 'Event not found' },
				{ status: 404 },
			);
	}
	const [row] = await db
		.update(eventBookings)
		.set({
			wineEventId: b.wineEventId ?? existing.wineEventId,
			guestName: b.guestName ?? existing.guestName,
			partySize: b.partySize ?? existing.partySize,
			status: b.status ?? existing.status,
		})
		.where(eq(eventBookings.id, id))
		.returning();
	return NextResponse.json({ booking: row });
}

export async function DELETE(_req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const { id } = await ctx.params;
	const [row] = await db
		.delete(eventBookings)
		.where(eq(eventBookings.id, id))
		.returning();
	if (!row)
		return NextResponse.json(
			{ error: 'Not found' },
			{ status: 404 },
		);
	return NextResponse.json({ ok: true });
}
