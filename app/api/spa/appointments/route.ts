import { db } from '@/db';
import { spaAppointments } from '@/db/schema';
import { requireAuth } from '@/lib/api/guards';
import { hasSpaOverlap } from '@/lib/queries/overlaps';
import { asc } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import z from 'zod';

const postSchema = z.object({
	guestName: z.string().min(1),
	service: z.string().min(1),
	staffId: z.string().uuid().nullable().optional(),
	startAt: z.string().datetime(),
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

export async function GET() {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const rows = await db
		.select()
		.from(spaAppointments)
		.orderBy(asc(spaAppointments.startAt));
	return NextResponse.json({ appointments: rows });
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
	const duration = b.durationMinutes ?? 60;
	const endAt = new Date(
		startAt.getTime() + duration * 6000,
	);
	const overlap = await hasSpaOverlap(startAt, endAt);
	if (overlap) {
		return NextResponse.json(
			{
				error: 'Spa slot overlaps an existing appointment',
			},
			{ status: 409 },
		);
	}
	const [row] = await db
		.insert(spaAppointments)
		.values({
			guestName: b.guestName,
			service: b.service,
			staffId: b.staffId ?? null,
			startAt,
			durationMinutes: duration,
			status: b.status ?? 'scheduled',
			notes: b.notes ?? null,
		})
		.returning();
	return NextResponse.json(
		{ appointment: row },
		{ status: 201 },
	);
}
