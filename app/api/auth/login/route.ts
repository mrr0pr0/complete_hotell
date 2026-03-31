import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { staff } from '@/db/schema';
import { SESSION_COOKIE } from '@/lib/auth/constants';
import { createSessionToken } from '@/lib/auth/session';

const bodySchema = z.object({
	email: z.string().email(),
	password: z.string().min(1),
});

export async function POST(req: Request) {
	try {
		const json = await req.json().catch(() => null);
		const parsed = bodySchema.safeParse(json);
		if (!parsed.success) {
			return NextResponse.json(
				{ error: 'Invalid body' },
				{ status: 400 },
			);
		}
		const { email, password } = parsed.data;

		const [row] = await db
			.select()
			.from(staff)
			.where(eq(staff.email, email.toLowerCase()))
			.limit(1);

		if (!row || !row.active) {
			return NextResponse.json(
				{ error: 'Invalid credentials' },
				{ status: 401 },
			);
		}

		const ok = bcrypt.compareSync(
			password,
			row.passwordHash,
		);
		if (!ok) {
			return NextResponse.json(
				{ error: 'Invalid credentials' },
				{ status: 401 },
			);
		}

		const token = await createSessionToken({
			sub: row.id,
			email: row.email,
			name: row.name,
			role: row.role,
		});

		const res = NextResponse.json({
			user: {
				id: row.id,
				email: row.email,
				name: row.name,
				role: row.role,
			},
		});
		res.cookies.set(SESSION_COOKIE, token, {
			httpOnly: true,
			sameSite: 'lax',
			secure: process.env.NODE_ENV === 'production',
			path: '/',
			maxAge: 60 * 60 * 24 * 7,
		});
		return res;
	} catch (e) {
		console.error(e);
		return NextResponse.json(
			{
				error:
					'Server error. Check DATABASE_URL and that the database is migrated and seeded.',
			},
			{ status: 500 },
		);
	}
}
