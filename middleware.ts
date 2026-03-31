import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';
import { SESSION_COOKIE } from '@/lib/auth/constants';
import { getAuthSecretBytes } from '@/lib/auth/secret';
import { canAccessPath } from '@/lib/auth/rbac';
import type { StaffRole } from '@/lib/auth/session';

const publicPrefixes = [
	'/_next',
	'/favicon.ico',
	'/next.svg',
	'/vercel.svg',
];

export async function middleware(request: NextRequest) {
	const { pathname } = request.nextUrl;

	if (publicPrefixes.some((p) => pathname.startsWith(p))) {
		return NextResponse.next();
	}
	if (pathname === '/login') {
		return NextResponse.next();
	}
	if (
		pathname.startsWith('/api/auth/login') ||
		pathname.startsWith('/api/auth/logout')
	) {
		return NextResponse.next();
	}

	const secret = getAuthSecretBytes();
	const token = request.cookies.get(SESSION_COOKIE)?.value;
	if (!token) {
		if (pathname.startsWith('/api')) {
			return NextResponse.json(
				{ error: 'Unauthorized' },
				{ status: 401 },
			);
		}
		return NextResponse.redirect(
			new URL('/login', request.url),
		);
	}

	try {
		const { payload } = await jwtVerify(token, secret);
		const role = payload.role as StaffRole;
		if (
			pathname.startsWith('/api') &&
			!pathname.startsWith('/api/auth')
		) {
			const denied = !canAccessPath(role, pathname);
			if (denied) {
				return NextResponse.json(
					{ error: 'Forbidden' },
					{ status: 403 },
				);
			}
		}
		if (!pathname.startsWith('/api')) {
			const denied = !canAccessPath(role, pathname);
			if (denied) {
				return NextResponse.redirect(
					new URL('/', request.url),
				);
			}
		}
	} catch {
		if (pathname.startsWith('/api')) {
			return NextResponse.json(
				{ error: 'Unauthorized' },
				{ status: 401 },
			);
		}
		return NextResponse.redirect(
			new URL('/login', request.url),
		);
	}

	return NextResponse.next();
}

export const config = {
	matcher: [
		'/((?!_next/static|_next/image|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
	],
};
