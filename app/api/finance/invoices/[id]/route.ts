import { NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { invoices } from '@/db/schema';
import {
	requireAuth,
	requireFinanceAccess,
} from '@/lib/api/guards';

const lineItemSchema = z.object({
	description: z.string(),
	amount: z.string(),
});

const patchSchema = z.object({
	invoiceNumber: z.string().min(1).optional(),
	guestName: z.string().min(1).optional(),
	guestEmail: z.string().email().nullable().optional(),
	lineItems: z.array(lineItemSchema).optional(),
	subtotal: z.union([z.string(), z.number()]).optional(),
	tax: z.union([z.string(), z.number()]).optional(),
	total: z.union([z.string(), z.number()]).optional(),
	status: z
		.enum(['draft', 'sent', 'paid', 'overdue', 'void'])
		.optional(),
	dueDate: z.string().datetime().nullable().optional(),
	paidAt: z.string().datetime().nullable().optional(),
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
		.from(invoices)
		.where(eq(invoices.id, id))
		.limit(1);
	if (!row)
		return NextResponse.json(
			{ error: 'Not found' },
			{ status: 404 },
		);
	return NextResponse.json({ invoice: row });
}

export async function PATCH(req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	const denied = requireFinanceAccess(session!.role);
	if (denied) return denied;
	const { id } = await ctx.params;
	const [existing] = await db
		.select()
		.from(invoices)
		.where(eq(invoices.id, id))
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
		.update(invoices)
		.set({
			invoiceNumber:
				b.invoiceNumber ?? existing.invoiceNumber,
			guestName: b.guestName ?? existing.guestName,
			guestEmail:
				b.guestEmail !== undefined
					? b.guestEmail
					: existing.guestEmail,
			lineItems: b.lineItems ?? existing.lineItems,
			subtotal:
				b.subtotal !== undefined
					? String(b.subtotal)
					: existing.subtotal,
			tax:
				b.tax !== undefined ? String(b.tax) : existing.tax,
			total:
				b.total !== undefined
					? String(b.total)
					: existing.total,
			status: b.status ?? existing.status,
			dueDate:
				b.dueDate !== undefined
					? b.dueDate
						? new Date(b.dueDate)
						: null
					: existing.dueDate,
			paidAt:
				b.paidAt !== undefined
					? b.paidAt
						? new Date(b.paidAt)
						: null
					: existing.paidAt,
		})
		.where(eq(invoices.id, id))
		.returning();
	return NextResponse.json({ invoice: row });
}

export async function DELETE(_req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	const denied = requireFinanceAccess(session!.role);
	if (denied) return denied;
	const { id } = await ctx.params;
	const [row] = await db
		.delete(invoices)
		.where(eq(invoices.id, id))
		.returning();
	if (!row)
		return NextResponse.json(
			{ error: 'Not found' },
			{ status: 404 },
		);
	return NextResponse.json({ ok: true });
}
