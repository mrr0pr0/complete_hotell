import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/db';
import { restaurantTables } from '@/db/schema';
import { requireAuth } from '@/lib/api/guards';
import { eq } from 'drizzle-orm';

const postSchema = z.object({
	label: z.string().min(1),
	capacity: z.number().int().positive(),
	zone: z.string().optional(),
	active: z.boolean().optional(),
});

export async function GET(req: Request) {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const { searchParams } = new URL(req.url);
	const zone = searchParams.get('zone');
	const list = zone
		? await db
				.select()
				.from(restaurantTables)
				.where(eq(restaurantTables.zone, zone))
		: await db.select().from(restaurantTables);
	return NextResponse.json({ tables: list });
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
	const [row] = await db
		.insert(restaurantTables)
		.values({
			label: b.label,
			capacity: b.capacity,
			zone: b.zone ?? 'main',
			active: b.active ?? true,
		})
		.returning();
	return NextResponse.json({ table: row }, { status: 201 });
}
