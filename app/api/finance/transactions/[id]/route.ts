import { NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { transactions } from '@/db/schema';
import {
	requireAuth,
	requireFinanceAccess,
} from '@/lib/api/guards';

const patchSchema = z.object({
	type: z
		.enum(['payment', 'refund', 'adjustment', 'deposit'])
		.optional(),
	amount: z.union([z.string(), z.number()]).optional(),
	category: z.string().min(1).optional(),
	description: z.string().nullable().optional(),
	referenceType: z.string().nullable().optional(),
	referenceId: z.string().uuid().nullable().optional(),
});

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	const denied = requireFinanceAccess(session!.role);
	if (denied) return denied;
	const { id } = await ctx.params;
	const [row] = await db
		.select()
		.from(transactions)
		.where(eq(transactions.id, id))
		.limit(1);
	if (!row)
		return NextResponse.json(
			{ error: 'Not found' },
			{ status: 404 },
		);
	return NextResponse.json({ transaction: row });
}

export async function PATCH(req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	const denied = requireFinanceAccess(session!.role);
	if (denied) return denied;
	const { id } = await ctx.params;
	const [existing] = await db
		.select()
		.from(transactions)
		.where(eq(transactions.id, id))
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
		.update(transactions)
		.set({
			type: b.type ?? existing.type,
			amount:
				b.amount !== undefined
					? String(b.amount)
					: existing.amount,
			category: b.category ?? existing.category,
			description:
				b.description !== undefined
					? b.description
					: existing.description,
			referenceType:
				b.referenceType !== undefined
					? b.referenceType
					: existing.referenceType,
			referenceId:
				b.referenceId !== undefined
					? b.referenceId
					: existing.referenceId,
		})
		.where(eq(transactions.id, id))
		.returning();
	return NextResponse.json({ transaction: row });
}

export async function DELETE(_req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	const denied = requireFinanceAccess(session!.role);
	if (denied) return denied;
	const { id } = await ctx.params;
	const [row] = await db
		.delete(transactions)
		.where(eq(transactions.id, id))
		.returning();
	if (!row)
		return NextResponse.json(
			{ error: 'Not found' },
			{ status: 404 },
		);
	return NextResponse.json({ ok: true });
}
