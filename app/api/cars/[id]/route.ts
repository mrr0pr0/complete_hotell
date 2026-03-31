import { NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { cars } from '@/db/schema';
import { requireAuth } from '@/lib/api/guards';

const patchSchema = z.object({
	make: z.string().min(1).optional(),
	model: z.string().min(1).optional(),
	year: z.number().int().optional(),
	dailyRate: z.union([z.string(), z.number()]).optional(),
	status: z
		.enum(['available', 'rented', 'maintenance'])
		.optional(),
	color: z.string().nullable().optional(),
	licensePlate: z.string().nullable().optional(),
});

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const { id } = await ctx.params;
	const [row] = await db
		.select()
		.from(cars)
		.where(eq(cars.id, id))
		.limit(1);
	if (!row)
		return NextResponse.json(
			{ error: 'Not found' },
			{ status: 404 },
		);
	return NextResponse.json({ car: row });
}

export async function PATCH(req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const { id } = await ctx.params;
	const [existing] = await db
		.select()
		.from(cars)
		.where(eq(cars.id, id))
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
		.update(cars)
		.set({
			make: b.make ?? existing.make,
			model: b.model ?? existing.model,
			year: b.year ?? existing.year,
			dailyRate:
				b.dailyRate !== undefined
					? String(b.dailyRate)
					: existing.dailyRate,
			status: b.status ?? existing.status,
			color:
				b.color !== undefined ? b.color : existing.color,
			licensePlate:
				b.licensePlate !== undefined
					? b.licensePlate
					: existing.licensePlate,
		})
		.where(eq(cars.id, id))
		.returning();
	return NextResponse.json({ car: row });
}

export async function DELETE(_req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const { id } = await ctx.params;
	const [row] = await db
		.delete(cars)
		.where(eq(cars.id, id))
		.returning();
	if (!row)
		return NextResponse.json(
			{ error: 'Not found' },
			{ status: 404 },
		);
	return NextResponse.json({ ok: true });
}
