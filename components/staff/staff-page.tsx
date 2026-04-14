'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

type Staff = {
	id: string;
	name: string;
	email: string;
	role: string;
	department: string;
	active: boolean;
};
type Shift = {
	id: string;
	weekday: number;
	startTime: string;
	endTime: string;
};

export function StaffPage() {
	const [staff, setStaff] = React.useState<Staff[]>([]);
	const [shifts, setShifts] = React.useState<
		Record<string, Shift[]>
	>({});
	const [sel, setSel] = React.useState<string | null>(null);

	React.useEffect(() => {
		void fetch('/api/staff')
			.then((r) => r.json())
			.then((d) => setStaff(d.staff ?? []));
	}, []);

	React.useEffect(() => {
		if (!staff[0]) return;
		const id = sel ?? staff[0].id;
		void fetch(`/api/staff/${id}/shifts`)
			.then((r) => r.json())
			.then((d) =>
				setShifts((s) => ({ ...s, [id]: d.shifts ?? [] })),
			);
	}, [staff, sel]);

	const days = [
		'Mon',
		'Tue',
		'Wed',
		'Thu',
		'Fri',
		'Sat',
		'Sun',
	];

	return (
		<div className="space-y-6">
			<div>
				<h1 className="text-2xl font-semibold">Staff</h1>
				<p className="text-sm text-zinc-500">
					Directory and weekly shifts
				</p>
			</div>

			<div className="grid gap-6 lg:grid-cols-2">
				<Card>
					<CardHeader>
						<CardTitle>Team</CardTitle>
					</CardHeader>
					<CardContent className="space-y-2">
						{staff.map((s, i) => (
							<motion.button
								key={s.id}
								type="button"
								initial={{ opacity: 0, y: 6 }}
								animate={{ opacity: 1, y: 0 }}
								transition={{ delay: i * 0.03 }}
								onClick={() => setSel(s.id)}
								className={`flex w-full items-center justify-between rounded-lg border p-3 text-left text-sm ${
									(sel ?? staff[0]?.id) === s.id
										? 'border-amber-400 bg-amber-50 dark:border-amber-700 dark:bg-amber-950/30'
										: 'border-zinc-100 dark:border-zinc-800'
								}`}
							>
								<div>
									<p className="font-medium">{s.name}</p>
									<p className="text-xs text-zinc-500">
										{s.department}
									</p>
								</div>
								<Badge className="capitalize">
									{s.role}
								</Badge>
							</motion.button>
						))}
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle>Shifts (sample week)</CardTitle>
					</CardHeader>
					<CardContent>
						<table className="w-full text-left text-sm">
							<thead>
								<tr className="border-b text-xs text-zinc-500">
									<th className="py-2">Day</th>
									<th>Hours</th>
								</tr>
							</thead>
							<tbody>
								{(
									shifts[sel ?? staff[0]?.id ?? ''] ?? []
								).map((sh) => (
									<tr
										key={sh.id}
										className="border-b border-zinc-100 dark:border-zinc-800"
									>
										<td className="py-2">
											{days[sh.weekday - 1] ?? sh.weekday}
										</td>
										<td>
											{sh.startTime} – {sh.endTime}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</CardContent>
				</Card>
			</div>
		</div>
	);
}
