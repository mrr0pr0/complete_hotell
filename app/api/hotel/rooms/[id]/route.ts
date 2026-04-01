import { db } from '@/db';
import { rooms } from '@/db/schema';
import { requireAuth } from '@/lib/api/guards';
import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import z from 'zod';

const patchSchema = z.object({
	number: z.string().min(1).optional(),
	floor: z.number().int().optional(),
	type: z.string().min(1).optional(),
	pricePerNight: z
		.union([z.string(), z.number()])
		.optional(),
	status: z
		.enum(['available', 'occupied', 'maintenance'])
		.optional(),
	amenities: z.array(z.string()).optional(),
});

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const { id } = await ctx.params;
	const [row] = await db
		.select()
		.from(rooms)
		.where(eq(rooms.id, id))
		.limit(1);
	if (!row)
		return NextResponse.json(
			{ error: 'Not Found' },
			{ status: 404 },
		);
	return NextResponse.json({ room: row });
}

export async function PATCH(req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const { id } = await ctx.params;
	const json = await req.json().catch(() => null);
	const parsed = patchSchema.safeParse(json);
	if (!parsed.success) {
		return NextResponse.json(
			{ error: parsed.error.flatten() },
			{ status: 400 },
		);
	}
	const b = parsed.data;
	const [row] = await db
		.update(rooms)
		.set({
			...('number' in b && b.number !== undefined
				? { number: b.number }
				: {}),
			...('floor' in b && b.floor !== undefined
				? { floor: b.floor }
				: {}),
			...('type' in b && b.type !== undefined
				? { type: b.type }
				: {}),
			...('pricePerNight' in b &&
			b.pricePerNight !== undefined
				? { pricePerNight: String(b.pricePerNight) }
				: {}),
			...('status' in b && b.status !== undefined
				? { status: b.status }
				: {}),
			...('amenities' in b && b.amenities !== undefined
				? { amenities: b.amenities }
				: {}),
		})
		.where(eq(rooms.id, id))
		.returning();
	if (!row)
		return NextResponse.json(
			{ error: 'Not found' },
			{ status: 404 },
		);
	return NextResponse.json({ room: row });
}

export async function DELETE(_req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const { id } = await ctx.params;
	const [row] = await db
		.delete(rooms)
		.where(eq(rooms.id, id))
		.returning();
	if (!row)
		return NextResponse.json(
			{ error: 'Not Found' },
			{ status: 404 },
		);
	return NextResponse.json({ ok: true });
}
