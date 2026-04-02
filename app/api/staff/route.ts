import { NextResponse } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { db } from '@/db';
import { staff } from '@/db/schema';
import { requireAuth } from '@/lib/api/guards';

const postSchema = z.object({
	name: z.string().min(1),
	email: z.string().email(),
	password: z.string().min(6),
	role: z.enum(['admin', 'manager', 'staff', 'finance']),
	department: z.string().min(1),
	active: z.boolean().optional(),
});

export async function GET() {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const rows = await db
		.select({
			id: staff.id,
			name: staff.name,
			email: staff.email,
			role: staff.role,
			department: staff.department,
			active: staff.active,
			createdAt: staff.createdAt,
		})
		.from(staff);
	return NextResponse.json({ staff: rows });
}

export async function POST(req: Request) {
	const { session, response } = await requireAuth();
	if (response) return response;
	if (!['admin', 'manager'].includes(session!.role)) {
		return NextResponse.json(
			{ error: 'Forbidden' },
			{ status: 403 },
		);
	}
	const json = await req.json().catch(() => null);
	const parsed = postSchema.safeParse(json);
	if (!parsed.success) {
		return NextResponse.json(
			{ error: parsed.error.flatten() },
			{ status: 400 },
		);
	}
	const b = parsed.data;
	const passwordHash = bcrypt.hashSync(b.password, 10);
	const [row] = await db
		.insert(staff)
		.values({
			name: b.name,
			email: b.email.toLowerCase(),
			passwordHash,
			role: b.role,
			department: b.department,
			active: b.active ?? true,
		})
		.returning({
			id: staff.id,
			name: staff.name,
			email: staff.email,
			role: staff.role,
			department: staff.department,
			active: staff.active,
			createdAt: staff.createdAt,
		});
	return NextResponse.json({ staff: row }, { status: 201 });
}
