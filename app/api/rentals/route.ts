import { db } from '@/db';
import { carRentals } from '@/db/schema';
import { requireAuth } from '@/lib/api/guards';
import { hasCarRentalOverlap } from '@/lib/queries/overlaps';
import { desc } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import z from 'zod';

const postSchema = z.object({
	carId: z.string().uuid(),
	guestName: z.string().min(1),
	guestEmail: z.string().email().optional(),
	startAt: z.string().datetime(),
	endAt: z.string().datetime(),
	status: z
		.enum(['pending', 'active', 'completed', 'cancelled'])
		.optional(),
	totalAmount: z.union([z.string(), z.number()]),
});

export async function GET() {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const rows = await db
		.select()
		.from(carRentals)
		.orderBy(desc(carRentals.startAt));
	return NextResponse.json({ rentals: rows });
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
			{ error: 'Invalid date range' },
			{ status: 400 },
		);
	}
	const overlap = await hasCarRentalOverlap(
		b.carId,
		startAt,
		endAt,
	);
	if (overlap) {
		return NextResponse.json(
			{ error: 'Vehicle not available for these dates' },
			{ status: 409 },
		);
	}
	const [row] = await db
		.insert(carRentals)
		.values({
			carId: b.carId,
			guestName: b.guestName,
			guestEmail: b.guestEmail ?? null,
			startAt,
			endAt,
			status: b.status ?? 'pending',
			totalAmount: String(b.totalAmount),
		})
		.returning();
	return NextResponse.json(
		{ rental: row },
		{ status: 201 },
	);
}
