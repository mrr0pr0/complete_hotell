import { NextResponse } from 'next/server';
import { z } from 'zod';
import { desc } from 'drizzle-orm';
import { db } from '@/db';
import { transactions } from '@/db/schema';
import {
	requireAuth,
	requireFinanceAccess,
} from '@/lib/api/guards';

const postSchema = z.object({
	type: z.enum([
		'payment',
		'refund',
		'adjustment',
		'deposit',
	]),
	amount: z.union([z.string(), z.number()]),
	category: z.string().min(1),
	description: z.string().nullable().optional(),
	referenceType: z.string().nullable().optional(),
	referenceId: z.string().uuid().nullable().optional(),
});

export async function GET() {
	const { session, response } = await requireAuth();
	if (response) return response;
	const denied = requireFinanceAccess(session!.role);
	if (denied) return denied;
	const rows = await db
		.select()
		.from(transactions)
		.orderBy(desc(transactions.createdAt));
	return NextResponse.json({ transactions: rows });
}

export async function POST(req: Request) {
	const { session, response } = await requireAuth();
	if (response) return response;
	const denied = requireFinanceAccess(session!.role);
	if (denied) return denied;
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
		.insert(transactions)
		.values({
			type: b.type,
			amount: String(b.amount),
			category: b.category,
			description: b.description ?? null,
			referenceType: b.referenceType ?? null,
			referenceId: b.referenceId ?? null,
		})
		.returning();
	return NextResponse.json(
		{ transaction: row },
		{ status: 201 },
	);
}
