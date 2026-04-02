'use client';

import { LogOut, User } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import type { StaffRole } from '@/lib/auth/session';

export function TopBar({
	user,
}: {
	user: {
		name: string;
		email: string;
		role: StaffRole;
	} | null;
}) {
	const router = useRouter();

	async function logout() {
		await fetch('/api/auth/logout', { method: 'POST' });
		router.push('/login');
		router.refresh();
	}

	return (
		<header className="flex h-16 items-center justify-between border-b border-zinc-200/80 bg-white/80 px-6 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/80">
			<div />
			<div className="flex items-center gap-3">
				<ThemeToggle />
				{user && (
					<div className="hidden items-center gap-2 rounded-lg border border-zinc-200/80 px-3 py-1.5 text-sm dark:border-zinc-800 sm:flex">
						<User className="h-4 w-4 text-zinc-500" />
						<div className="text-right leading-tight">
							<p className="font-medium">{user.name}</p>
							<p className="text-xs capitalize text-zinc-500">
								{user.role}
							</p>
						</div>
					</div>
				)}
				<Button
					type="button"
					variant="outline"
					size="sm"
					onClick={() => void logout()}
				>
					<LogOut className="mr-2 h-4 w-4" />
					Log out
				</Button>
			</div>
		</header>
	);
}
