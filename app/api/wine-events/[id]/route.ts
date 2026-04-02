import { NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { wineEvents } from '@/db/schema';
import { requireAuth } from '@/lib/api/guards';

const patchSchema = z.object({
	title: z.string().min(1).optional(),
	description: z.string().nullable().optional(),
	startsAt: z.string().datetime().optional(),
	endsAt: z.string().datetime().optional(),
	capacity: z.number().int().positive().optional(),
	pricePerGuest: z
		.union([z.string(), z.number()])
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
		.from(wineEvents)
		.where(eq(wineEvents.id, id))
		.limit(1);
	if (!row)
		return NextResponse.json(
			{ error: 'Not found' },
			{ status: 404 },
		);
	return NextResponse.json({ event: row });
}

export async function PATCH(req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	if (!['admin', 'manager'].includes(session!.role)) {
		return NextResponse.json(
			{ error: 'Forbidden' },
			{ status: 403 },
		);
	}
	const { id } = await ctx.params;
	const [existing] = await db
		.select()
		.from(wineEvents)
		.where(eq(wineEvents.id, id))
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
	const startsAt = b.startsAt
		? new Date(b.startsAt)
		: existing.startsAt;
	const endsAt = b.endsAt
		? new Date(b.endsAt)
		: existing.endsAt;
	if (endsAt <= startsAt) {
		return NextResponse.json(
			{ error: 'Invalid time range' },
			{ status: 400 },
		);
	}
	const [row] = await db
		.update(wineEvents)
		.set({
			title: b.title ?? existing.title,
			description:
				b.description !== undefined
					? b.description
					: existing.description,
			startsAt,
			endsAt,
			capacity: b.capacity ?? existing.capacity,
			pricePerGuest:
				b.pricePerGuest !== undefined
					? String(b.pricePerGuest)
					: existing.pricePerGuest,
		})
		.where(eq(wineEvents.id, id))
		.returning();
	return NextResponse.json({ event: row });
}

export async function DELETE(_req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	if (!['admin', 'manager'].includes(session!.role)) {
		return NextResponse.json(
			{ error: 'Forbidden' },
			{ status: 403 },
		);
	}
	const { id } = await ctx.params;
	const [row] = await db
		.delete(wineEvents)
		.where(eq(wineEvents.id, id))
		.returning();
	if (!row)
		return NextResponse.json(
			{ error: 'Not found' },
			{ status: 404 },
		);
	return NextResponse.json({ ok: true });
}
