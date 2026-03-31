import { getSession, StaffRole } from '@/lib/auth/session';
import { NextResponse } from 'next/server';
import {
	canAccessPath,
	canMutateFinance,
} from '@/lib/auth/rbac';

export async function requireAuth() {
	const session = await getSession();
	if (!session) {
		return {
			session: null as null,
			response: NextResponse.json(
				{ error: 'Unauthorized' },
				{ status: 401 },
			),
		};
	}
	return { session, response: null as null };
}

/** Finance section: admin, manager, finance */
export function requireFinanceAccess(role: StaffRole) {
	if (!canMutateFinance(role)) {
		return NextResponse.json(
			{ error: 'Forbidden' },
			{ status: 403 },
		);
	}
	return null;
}

export function guardPath(
	role: StaffRole,
	pathname: string,
) {
	if (!canAccessPath(role, pathname)) {
		return NextResponse.json(
			{ error: 'Forbidden' },
			{ status: 403 },
		);
	}
	return null;
}
