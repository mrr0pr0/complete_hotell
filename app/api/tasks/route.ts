import { NextResponse } from 'next/server';
import { z } from 'zod';
import { desc } from 'drizzle-orm';
import { db } from '@/db';
import { tasks } from '@/db/schema';
import { requireAuth } from '@/lib/api/guards';

const postSchema = z.object({
	title: z.string().min(1),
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

export async function GET() {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const rows = await db
		.select()
		.from(tasks)
		.orderBy(desc(tasks.createdAt));
	return NextResponse.json({ tasks: rows });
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
		.insert(tasks)
		.values({
			title: b.title,
			description: b.description ?? null,
			assigneeId: b.assigneeId ?? null,
			status: b.status ?? 'todo',
			priority: b.priority ?? 'medium',
			dueDate: b.dueDate ? new Date(b.dueDate) : null,
		})
		.returning();
	return NextResponse.json({ task: row }, { status: 201 });
}
