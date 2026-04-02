import { NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { tasks } from '@/db/schema';
import { requireAuth } from '@/lib/api/guards';

const patchSchema = z.object({
	title: z.string().min(1).optional(),
	description: z.string().nullable().optional(),
	assigneeId: z.string().uuid().nullable().optional(),
	status: z
		.enum(['todo', 'in_progress', 'review', 'done'])
		.optional(),
	priority: z
		.enum(['low', 'medium', 'high', 'urgent'])
		.optional(),
	dueDate: z.string().datetime().nullable().optional(),
});

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const { id } = await ctx.params;
	const [row] = await db
		.select()
		.from(tasks)
		.where(eq(tasks.id, id))
		.limit(1);
	if (!row)
		return NextResponse.json(
			{ error: 'Not found' },
			{ status: 404 },
		);
	return NextResponse.json({ task: row });
}

export async function PATCH(req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const { id } = await ctx.params;
	const [existing] = await db
		.select()
		.from(tasks)
		.where(eq(tasks.id, id))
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
		.update(tasks)
		.set({
			title: b.title ?? existing.title,
			description:
				b.description !== undefined
					? b.description
					: existing.description,
			assigneeId:
				b.assigneeId !== undefined
					? b.assigneeId
					: existing.assigneeId,
			status: b.status ?? existing.status,
			priority: b.priority ?? existing.priority,
			dueDate:
				b.dueDate !== undefined
					? b.dueDate
						? new Date(b.dueDate)
						: null
					: existing.dueDate,
		})
		.where(eq(tasks.id, id))
		.returning();
	return NextResponse.json({ task: row });
}

export async function DELETE(_req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const { id } = await ctx.params;
	const [row] = await db
		.delete(tasks)
		.where(eq(tasks.id, id))
		.returning();
	if (!row)
		return NextResponse.json(
			{ error: 'Not found' },
			{ status: 404 },
		);
	return NextResponse.json({ ok: true });
}
