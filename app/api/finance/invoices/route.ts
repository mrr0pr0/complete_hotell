import { db } from '@/db';
import { invoices } from '@/db/schema';
import {
	requireAuth,
	requireFinanceAccess,
} from '@/lib/api/guards';
import { desc } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import z from 'zod';

const lineItemSchema = z.object({
	description: z.string(),
	amount: z.string(),
});

const postSchema = z.object({
	invoiceNumber: z.string().min(1),
	guestName: z.string().min(1),
	guestEmail: z.string().email().optional(),
	lineItems: z.array(lineItemSchema).min(1),
	subtotal: z.union([z.string(), z.number()]),
	tax: z.union([z.string(), z.number()]).optional(),
	total: z.union([z.string(), z.number()]),
	status: z
		.enum(['draft', 'sent', 'paid', 'overdue', 'void'])
		.optional(),
	dueDate: z.string().datetime().nullable().optional(),
	paidAt: z.string().datetime().nullable().optional(),
});

export async function GET() {
	const { session, response } = await requireAuth();
	if (response) return response;
	const denied = requireFinanceAccess(session!.role);
	if (denied) return denied;
	const rows = await db
		.select()
		.from(invoices)
		.orderBy(desc(invoices.createdAt));
	return NextResponse.json({ invoices: rows });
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
		.insert(invoices)
		.values({
			invoiceNumber: b.invoiceNumber,
			guestName: b.guestName,
			guestEmail: b.guestEmail ?? null,
			lineItems: b.lineItems,
			subtotal: String(b.subtotal),
			tax: String(b.tax ?? 0),
			total: String(b.total),
			status: b.status ?? 'draft',
			dueDate: b.dueDate ? new Date(b.dueDate) : null,
			paidAt: b.paidAt ? new Date(b.paidAt) : null,
		})
		.returning();
	return NextResponse.json(
		{ invoice: row },
		{ status: 201 },
	);
}
