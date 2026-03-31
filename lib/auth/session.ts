import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { SESSION_COOKIE } from './constants';

export type StaffRole =
	| 'admin'
	| 'manager'
	| 'staff'
	| 'finance';

export type SessionPayload = {
	sub: string;
	email: string;
	name: string;
	role: StaffRole;
	exp?: number;
};

import { getAuthSecretBytes } from './secret';

const getSecret = () => getAuthSecretBytes();

export async function createSessionToken(
	payload: Omit<SessionPayload, 'exp'>,
) {
	return new SignJWT({ ...payload })
		.setProtectedHeader({ alg: 'HS256' })
		.setSubject(payload.sub)
		.setIssuedAt()
		.setExpirationTime('7d')
		.sign(getSecret());
}

export async function verifySessionToken(
	token: string,
): Promise<SessionPayload | null> {
	try {
		const { payload } = await jwtVerify(token, getSecret());
		const sub = String(payload.sub ?? '');
		const email = String(payload.email ?? '');
		const name = String(payload.name ?? '');
		const role = payload.role as StaffRole;
		if (!sub || !email || !role) return null;
		return { sub, email, name, role };
	} catch {
		return null;
	}
}

export async function getSession(): Promise<SessionPayload | null> {
	const jar = await cookies();
	const raw = jar.get(SESSION_COOKIE)?.value;
	if (!raw) return null;
	return verifySessionToken(raw);
}

export async function setSessionCookie(token: string) {
	const jar = await cookies();
	jar.set(SESSION_COOKIE, token, {
		httpOnly: true,
		sameSite: 'lax',
		secure: process.env.NODE_ENV === 'production',
		path: '/',
		maxAge: 60 * 60 * 24 * 7,
	});
}

export async function clearSessionCookie() {
	const jar = await cookies();
	jar.delete(SESSION_COOKIE);
}
