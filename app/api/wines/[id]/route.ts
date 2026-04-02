import { NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { wines } from '@/db/schema';
import { requireAuth } from '@/lib/api/guards';

const patchSchema = z.object({
	name: z.string().min(1).optional(),
	region: z.string().min(1).optional(),
	vintage: z.number().int().nullable().optional(),
	pricePerBottle: z
		.union([z.string(), z.number()])
		.optional(),
	stock: z.number().int().nonnegative().optional(),
	category: z.string().min(1).optional(),
});

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const { id } = await ctx.params;
	const [row] = await db
		.select()
		.from(wines)
		.where(eq(wines.id, id))
		.limit(1);
	if (!row)
		return NextResponse.json(
			{ error: 'Not found' },
			{ status: 404 },
		);
	return NextResponse.json({ wine: row });
}

export async function PATCH(req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const { id } = await ctx.params;
	const [existing] = await db
		.select()
		.from(wines)
		.where(eq(wines.id, id))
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
	const [row] = await db
		.update(wines)
		.set({
			name: b.name ?? existing.name,
			region: b.region ?? existing.region,
			vintage:
				b.vintage !== undefined
					? b.vintage
					: existing.vintage,
			pricePerBottle:
				b.pricePerBottle !== undefined
					? String(b.pricePerBottle)
					: existing.pricePerBottle,
			stock: b.stock ?? existing.stock,
			category: b.category ?? existing.category,
		})
		.where(eq(wines.id, id))
		.returning();
	return NextResponse.json({ wine: row });
}

export async function DELETE(_req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const { id } = await ctx.params;
	const [row] = await db
		.delete(wines)
		.where(eq(wines.id, id))
		.returning();
	if (!row)
		return NextResponse.json(
			{ error: 'Not found' },
			{ status: 404 },
		);
	return NextResponse.json({ ok: true });
}
