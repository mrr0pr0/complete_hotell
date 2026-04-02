import { NextResponse } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { staff } from '@/db/schema';
import { requireAuth } from '@/lib/api/guards';

const patchSchema = z.object({
	name: z.string().min(1).optional(),
	email: z.string().email().optional(),
	password: z.string().min(6).optional(),
	role: z
		.enum(['admin', 'manager', 'staff', 'finance'])
		.optional(),
	department: z.string().min(1).optional(),
	active: z.boolean().optional(),
});

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const { id } = await ctx.params;
	const [row] = await db
		.select({
			id: staff.id,
			name: staff.name,
			email: staff.email,
			role: staff.role,
			department: staff.department,
			active: staff.active,
			createdAt: staff.createdAt,
		})
		.from(staff)
		.where(eq(staff.id, id))
		.limit(1);
	if (!row)
		return NextResponse.json(
			{ error: 'Not found' },
			{ status: 404 },
		);
	return NextResponse.json({ staff: row });
}

export async function PATCH(req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	if (!['admin', 'manager'].includes(session!.role)) {
		return NextResponse.json(
			{ error: 'Forbidden' },
			{ status: 403 },
		);
	}
	const { id } = await ctx.params;
	const [existing] = await db
		.select()
		.from(staff)
		.where(eq(staff.id, id))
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
	const passwordHash =
		b.password !== undefined
			? bcrypt.hashSync(b.password, 10)
			: existing.passwordHash;

	const [row] = await db
		.update(staff)
		.set({
			name: b.name ?? existing.name,
			email:
				b.email !== undefined
					? b.email.toLowerCase()
					: existing.email,
			passwordHash,
			role: b.role ?? existing.role,
			department: b.department ?? existing.department,
			active: b.active ?? existing.active,
		})
		.where(eq(staff.id, id))
		.returning({
			id: staff.id,
			name: staff.name,
			email: staff.email,
			role: staff.role,
			department: staff.department,
			active: staff.active,
			createdAt: staff.createdAt,
		});
	return NextResponse.json({ staff: row });
}

export async function DELETE(_req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	if (session!.role !== 'admin') {
		return NextResponse.json(
			{ error: 'Forbidden' },
			{ status: 403 },
		);
	}
	const { id } = await ctx.params;
	const [row] = await db
		.delete(staff)
		.where(eq(staff.id, id))
		.returning();
	if (!row)
		return NextResponse.json(
			{ error: 'Not found' },
			{ status: 404 },
		);
	return NextResponse.json({ ok: true });
}
