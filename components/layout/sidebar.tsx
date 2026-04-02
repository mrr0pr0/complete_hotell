'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import {
	Building2,
	Car,
	CalendarDays,
	ClipboardList,
	DollarSign,
	Grape,
	LayoutDashboard,
	Sparkles,
	Users,
	UtensilsCrossed,
	Wine,
	House,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const links = [
	{ href: '/', label: 'Dashboard', icon: LayoutDashboard },
	{ href: '/hotel', label: 'Hotel', icon: Building2 },
	{
		href: '/restaurant',
		label: 'Restaurant',
		icon: UtensilsCrossed,
	},
	{ href: '/car-rental', label: 'Car rental', icon: Car },
	{ href: '/spa', label: 'Spa', icon: Sparkles },
	{ href: '/wine-bar', label: 'Wine bar', icon: Wine },
	{ href: '/events', label: 'Events', icon: Grape },
	{ href: '/staff', label: 'Staff', icon: Users },
	{ href: '/tasks', label: 'Tasks', icon: ClipboardList },
	{ href: '/finance', label: 'Finance', icon: DollarSign },
];

export function Sidebar() {
	const pathname = usePathname();

	return (
		<aside className="fixed left-0 top-0 z-40 flex h-screen w-64 flex-col border-r border-zinc-200/80 bg-white/90 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/90">
			<div className="flex h-16 items-center gap-2 border-b border-zinc-200/80 px-5 dark:border-zinc-800">
				<span className="text-xl" aria-hidden>
					<House></House>
				</span>
				<div>
					<p className="text-sm font-semibold tracking-tight">
						Hotell Group
					</p>
					<p className="text-xs text-zinc-500">
						Luxury operations
					</p>
				</div>
			</div>
			<nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
				{links.map(({ href, label, icon: Icon }) => {
					const active =
						href === '/'
							? pathname === '/'
							: pathname.startsWith(href);
					return (
						<Link
							key={href}
							href={href}
							className="block rounded-lg"
						>
							<motion.span
								className={cn(
									'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
									active
										? 'bg-amber-100 text-amber-950 dark:bg-amber-950/40 dark:text-amber-100'
										: 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800',
								)}
								whileHover={{ x: 2 }}
								transition={{
									type: 'spring',
									stiffness: 400,
									damping: 30,
								}}
							>
								<Icon className="h-4 w-4 shrink-0 opacity-80" />
								{label}
							</motion.span>
						</Link>
					);
				})}
			</nav>
			<div className="border-t border-zinc-200/80 p-4 text-xs text-zinc-500 dark:border-zinc-800">
				<CalendarDays className="mb-1 inline h-3.5 w-3.5" />{' '}
				Real-time availability
			</div>
		</aside>
	);
}
