import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/db';
import { wines } from '@/db/schema';
import { requireAuth } from '@/lib/api/guards';

const postSchema = z.object({
	name: z.string().min(1),
	region: z.string().min(1),
	vintage: z.number().int().nullable().optional(),
	pricePerBottle: z.union([z.string(), z.number()]),
	stock: z.number().int().nonnegative().optional(),
	category: z.string().min(1),
});

export async function GET() {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const rows = await db.select().from(wines);
	return NextResponse.json({ wines: rows });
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
		.insert(wines)
		.values({
			name: b.name,
			region: b.region,
			vintage: b.vintage ?? null,
			pricePerBottle: String(b.pricePerBottle),
			stock: b.stock ?? 0,
			category: b.category,
		})
		.returning();
	return NextResponse.json({ wine: row }, { status: 201 });
}
