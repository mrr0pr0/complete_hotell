const FALLBACK =
	'development-only-auth-secret-min-32-characters-long!!';

export function getAuthSecretBytes() {
	const raw = process.env.AUTH_SECRET ?? FALLBACK;
	return new TextEncoder().encode(raw);
}
