import { StaffRole } from './session';

const financePaths = ['/finance', '/api/finance'];

export function canAccessPath(
	role: StaffRole,
	pathname: string,
): boolean {
	const isFinance = financePaths.some((p) =>
		pathname.startsWith(p),
	);
	if (isFinance) {
		return (
			role === 'admin' ||
			role === 'manager' ||
			role === 'finance'
		);
	}
	return true;
}

/** Create/update/delete invoices & transactions */
export function canMutateFinance(role: StaffRole): boolean {
	return (
		role === 'admin' ||
		role === 'manager' ||
		role === 'finance'
	);
}
