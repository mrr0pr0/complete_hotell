'use client';

import * as React from 'react';
import { ExportPdfButton } from '../pdf/export-pdf-button';
import { motion } from 'framer-motion';
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from '../ui/card';
import {
	Area,
	AreaChart,
	CartesianGrid,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from 'recharts';
import { Badge } from 'lucide-react';

type Stats = {
	kpis: {
		rooms: number;
		activeHotelBookings: number;
		revenue30d: string;
		spaToday: number;
		activeRentals: number;
		openTasks: number;
	};
	revenueByDay: { day: string; total: string }[];
	recentActivity: {
		kind: string;
		label: string | null;
		at: string;
		amount: string;
	}[];
};

export function DashboardHome() {
	const [data, setData] = React.useState<Stats | null>(
		null,
	);
	const reportRef = React.useRef<HTMLDivElement>(null);

	React.useEffect(() => {
		let cancelled = false;
		void (async () => {
			const res = await fetch('/api/dashboard/stats', {
				cache: 'no-store',
			});
			if (!res.ok) return;
			const json = (await res.json()) as Stats;
			if (!cancelled) setData(json);
		})();
		const t = setInterval(() => {
			void fetch('/api/dashboard/stats', {
				cache: 'no-store',
			}).then((r) =>
				r.json().then((json: Stats) => setData(json)),
			);
		}, 45000);
		return () => {
			cancelled = true;
			clearInterval(t);
		};
	}, []);

	const chartData =
		data?.revenueByDay.map((d) => ({
			day: d.day.slice(0, 10),
			revenue: Number(d.total),
		})) ?? [];

	return (
		<div className="space-y-6">
			<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<h1 className="text-2xl font-semibold tracking-tight">
						Dashboard
					</h1>
					<p className="text-sm text-zinc-500">
						APIs refresh every 45s for near real-time
						operations.
					</p>
				</div>
				<ExportPdfButton
					targetRef={reportRef}
					filename="revenue-report.pdf"
					label="Exsport revenue report"
				/>
			</div>

			<div
				ref={reportRef}
				className="space-y-6 rounded-xl bg-white p-4 text-zinc-900 shadow-sm dark:bg-zinc-950 dark:text-zinc-50"
			>
				<div className="border-b border-zinc-200 pb-4 dark:border-zinc-800">
					<p className="text-xs font-medium uppercase tracking-wider text-amber-700 dark:text-amber-400">
						Hotell Group
					</p>
					<h2 className="text-xl font-semibold">
						Revenue & operations report
					</h2>
					<p className="text-sm text-zinc-500">
						Generated {new Date().toLocaleString()}
					</p>
				</div>

				<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{[
						{
							label: 'Rooms',
							value: data?.kpis.rooms ?? '—',
						},
						{
							label: 'Active bookings',
							value: data?.kpis.activeHotelBookings ?? '—',
						},
						{
							label: 'Revenue (30d)',
							value: data
								? `$${Number(data.kpis.revenue30d).toLocaleString()}`
								: '—',
						},
						{
							label: 'Spa today',
							value: data?.kpis.spaToday ?? '—',
						},
						{
							label: 'Active rentals',
							value: data?.kpis.activeRentals ?? '—',
						},
						{
							label: 'Open tasks',
							value: data?.kpis.openTasks ?? '—',
						},
					].map((k, i) => (
						<motion.div
							key={k.label}
							initial={{ opacity: 0, y: 8 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ delay: i * 0.04 }}
						>
							<Card>
								<CardHeader className="pb-2">
									<CardTitle className="text-sm font-medium text-zinc-500">
										{k.label}
									</CardTitle>
								</CardHeader>
								<CardContent>
									<p className="text-2xl font-semibold tabular-nums">
										{k.value}
									</p>
								</CardContent>
							</Card>
						</motion.div>
					))}
				</div>

				<Card>
					<CardHeader>
						<CardTitle>Payment revenue (30 days)</CardTitle>
					</CardHeader>
					<CardContent className="h-72">
						{chartData.length === 0 ? (
							<p className="text-sm text-zinc-500">
								No chart data yet
							</p>
						) : (
							<ResponsiveContainer
								width="100%"
								height="100%"
							>
								<AreaChart data={chartData}>
									<defs>
										<linearGradient
											id="rev"
											x1="0"
											y1="0"
											x2="0"
											y2="1"
										>
											<stop
												offset="5%"
												stopColor="#d97706"
												stopOpacity={0.35}
											/>
											<stop
												offset="95%"
												stopColor="#d97706"
												stopOpacity={0}
											/>
										</linearGradient>
									</defs>
									<CartesianGrid
										strokeDasharray="3 3"
										className="stroke-zinc-200 dark:stroke-zinc-800"
									/>
									<XAxis
										dataKey="day"
										tick={{ fontSize: 11 }}
									/>
									<YAxis tick={{ fontSize: 11 }} />
									<Tooltip />
									<Area
										type="monotone"
										dataKey="revenue"
										stroke="#d97706"
										fillOpacity={1}
										fill="url(#rev)"
									/>
								</AreaChart>
							</ResponsiveContainer>
						)}
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle>Recent transactions</CardTitle>
					</CardHeader>
					<CardContent>
						<ul className="space-y-2">
							{(data?.recentActivity ?? []).map((a, i) => (
								<li
									key={i}
									className="flex items-center justify-between rounded-lg border border-zinc-100 px-3 py-2 text-sm dark:border-zinc-800"
								>
									<span className="truncate text-zinc-600 dark:text-zinc-300">
										{a.label ?? 'Payment'}
									</span>
									<Badge>
										${Number(a.amount).toLocaleString()}
									</Badge>
								</li>
							))}
						</ul>
					</CardContent>
				</Card>
			</div>
		</div>
	);
}
