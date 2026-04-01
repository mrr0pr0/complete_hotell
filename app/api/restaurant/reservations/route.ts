import { NextResponse } from 'next/server';
import { z } from 'zod';
import { desc } from 'drizzle-orm';
import { db } from '@/db';
import { tableReservations } from '@/db/schema';
import { requireAuth } from '@/lib/api/guards';
import { hasTableOverlap } from '@/lib/queries/overlaps';

const postSchema = z.object({
	tableId: z.string().uuid(),
	guestName: z.string().min(1),
	partySize: z.number().int().positive(),
	startAt: z.string().datetime(),
	endAt: z.string().datetime(),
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

export async function GET() {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const rows = await db
		.select()
		.from(tableReservations)
		.orderBy(desc(tableReservations.startAt));
	return NextResponse.json({ reservations: rows });
}

export async function POST(req: Request) {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const json = await req.json().catch(() => null);
	const parsed = postSchema.safeParse(json);
	if (!parsed.success) {
		return NextResponse.json(
			{ error: parsed.error.flatten() },
			{ status: 400 },
		);
	}
	const b = parsed.data;
	const startAt = new Date(b.startAt);
	const endAt = new Date(b.endAt);
	if (endAt <= startAt) {
		return NextResponse.json(
			{ error: 'Invalid time range' },
			{ status: 400 },
		);
	}
	const overlap = await hasTableOverlap(
		b.tableId,
		startAt,
		endAt,
	);
	if (overlap) {
		return NextResponse.json(
			{ error: 'Table not available for this time' },
			{ status: 409 },
		);
	}
	const [row] = await db
		.insert(tableReservations)
		.values({
			tableId: b.tableId,
			guestName: b.guestName,
			partySize: b.partySize,
			startAt,
			endAt,
			status: b.status ?? 'pending',
			orderNotes: b.orderNotes ?? null,
			orderSummary: b.orderSummary ?? null,
		})
		.returning();
	return NextResponse.json(
		{ reservation: row },
		{ status: 201 },
	);
}
