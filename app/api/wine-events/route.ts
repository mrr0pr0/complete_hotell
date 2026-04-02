import { NextResponse } from 'next/server';
import { z } from 'zod';
import { asc } from 'drizzle-orm';
import { db } from '@/db';
import { wineEvents } from '@/db/schema';
import { requireAuth } from '@/lib/api/guards';

const postSchema = z.object({
	title: z.string().min(1),
	description: z.string().nullable().optional(),
	startsAt: z.string().datetime(),
	endsAt: z.string().datetime(),
	capacity: z.number().int().positive(),
	pricePerGuest: z
		.union([z.string(), z.number()])
		.optional(),
});

export async function GET() {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const rows = await db
		.select()
		.from(wineEvents)
		.orderBy(asc(wineEvents.startsAt));
	return NextResponse.json({ events: rows });
}

export async function POST(req: Request) {
	const { session, response } = await requireAuth();
	if (response) return response;
	if (!['admin', 'manager'].includes(session!.role)) {
		return NextResponse.json(
			{ error: 'Forbidden' },
			{ status: 403 },
		);
	}
	const json = await req.json().catch(() => null);
	const parsed = postSchema.safeParse(json);
	if (!parsed.success) {
		return NextResponse.json(
			{ error: parsed.error.flatten() },
			{ status: 400 },
		);
	}
	const b = parsed.data;
	const startsAt = new Date(b.startsAt);
	const endsAt = new Date(b.endsAt);
	if (endsAt <= startsAt) {
		return NextResponse.json(
			{ error: 'Invalid time range' },
			{ status: 400 },
		);
	}
	const [row] = await db
		.insert(wineEvents)
		.values({
			title: b.title,
			description: b.description ?? null,
			startsAt,
			endsAt,
			capacity: b.capacity,
			pricePerGuest: String(b.pricePerGuest ?? 0),
		})
		.returning();
	return NextResponse.json({ event: row }, { status: 201 });
}
