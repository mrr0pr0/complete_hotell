'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
	Dialog,
	DialogContent,
	DialogTitle,
} from '@/components/ui/dialog';

type Table = {
	id: string;
	label: string;
	capacity: number;
	zone: string;
	active: boolean;
};
type Res = {
	id: string;
	tableId: string;
	guestName: string;
	partySize: number;
	startAt: string;
	endAt: string;
	status: string;
	orderNotes: string | null;
};

export function RestaurantPage() {
	const [tables, setTables] = React.useState<Table[]>([]);
	const [reservations, setReservations] = React.useState<
		Res[]
	>([]);
	const [open, setOpen] = React.useState(false);

	const load = React.useCallback(async () => {
		const [t, r] = await Promise.all([
			fetch('/api/restaurant/tables').then((x) => x.json()),
			fetch('/api/restaurant/reservations').then((x) =>
				x.json(),
			),
		]);
		setTables(t.tables ?? []);
		setReservations(r.reservations ?? []);
	}, []);

	React.useEffect(() => {
		void load();
		const i = setInterval(() => void load(), 60000);
		return () => clearInterval(i);
	}, [load]);

	async function onSubmit(
		e: React.FormEvent<HTMLFormElement>,
	) {
		e.preventDefault();
		const fd = new FormData(e.currentTarget);
		await fetch('/api/restaurant/reservations', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				tableId: String(fd.get('tableId')),
				guestName: String(fd.get('guestName')),
				partySize: Number(fd.get('partySize')),
				startAt: new Date(
					String(fd.get('startAt')),
				).toISOString(),
				endAt: new Date(
					String(fd.get('endAt')),
				).toISOString(),
				orderNotes: String(fd.get('notes') || ''),
			}),
		});
		setOpen(false);
		void load();
	}

	const today = new Date();
	today.setHours(0, 0, 0, 0);
	const dayRes = reservations.filter(
		(r) =>
			new Date(r.startAt) >= today &&
			new Date(r.startAt) <
				new Date(today.getTime() + 86400000),
	);

	return (
		<div className="space-y-6">
			<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<h1 className="text-2xl font-semibold">
						Restaurant
					</h1>
					<p className="text-sm text-zinc-500">
						Tables and reservations (today timeline)
					</p>
				</div>
				<Button type="button" onClick={() => setOpen(true)}>
					<Plus className="mr-2 h-4 w-4" /> Reservation
				</Button>
			</div>

			<div className="grid gap-6 lg:grid-cols-2">
				<Card>
					<CardHeader>
						<CardTitle>Tables</CardTitle>
					</CardHeader>
					<CardContent className="space-y-2">
						{tables.map((t, i) => (
							<motion.div
								key={t.id}
								initial={{ opacity: 0, x: -8 }}
								animate={{ opacity: 1, x: 0 }}
								transition={{ delay: i * 0.03 }}
								className="flex items-center justify-between rounded-lg border border-zinc-100 p-3 dark:border-zinc-800"
							>
								<div>
									<p className="font-medium">{t.label}</p>
									<p className="text-xs text-zinc-500">
										Seats {t.capacity} · {t.zone}
									</p>
								</div>
								<Badge>{t.active ? 'active' : 'off'}</Badge>
							</motion.div>
						))}
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle>Today&apos;s seatings</CardTitle>
					</CardHeader>
					<CardContent className="space-y-2 text-sm">
						{dayRes.length === 0 && (
							<p className="text-zinc-500">
								No reservations for today.
							</p>
						)}
						{dayRes.map((r) => (
							<div
								key={r.id}
								className="rounded-lg border border-zinc-100 p-3 dark:border-zinc-800"
							>
								<p className="font-medium">{r.guestName}</p>
								<p className="text-xs text-zinc-500">
									{new Date(r.startAt).toLocaleTimeString()}{' '}
									– {new Date(r.endAt).toLocaleTimeString()}
								</p>
								{r.orderNotes && (
									<p className="text-xs text-amber-700 dark:text-amber-400">
										Order: {r.orderNotes}
									</p>
								)}
							</div>
						))}
					</CardContent>
				</Card>
			</div>

			<Card>
				<CardHeader>
					<CardTitle>All reservations</CardTitle>
				</CardHeader>
				<CardContent className="max-h-96 overflow-auto text-sm">
					{reservations.map((r) => (
						<div
							key={r.id}
							className="border-b border-zinc-100 py-2 dark:border-zinc-800"
						>
							<span className="font-medium">
								{r.guestName}
							</span>{' '}
							· party {r.partySize} · {r.status}
						</div>
					))}
				</CardContent>
			</Card>

			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent>
					<DialogTitle>New table reservation</DialogTitle>
					<form
						onSubmit={onSubmit}
						className="space-y-3 pt-2"
					>
						<div>
							<Label htmlFor="tableId">Table</Label>
							<select
								id="tableId"
								name="tableId"
								required
								className="flex h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm dark:border-zinc-700 dark:bg-zinc-950"
							>
								{tables.map((t) => (
									<option key={t.id} value={t.id}>
										{t.label}
									</option>
								))}
							</select>
						</div>
						<div>
							<Label htmlFor="guestName">Guest</Label>
							<Input
								id="guestName"
								name="guestName"
								required
							/>
						</div>
						<div>
							<Label htmlFor="partySize">Party size</Label>
							<Input
								id="partySize"
								name="partySize"
								type="number"
								min={1}
								required
							/>
						</div>
						<div>
							<Label htmlFor="startAt">Start</Label>
							<Input
								id="startAt"
								name="startAt"
								type="datetime-local"
								required
							/>
						</div>
						<div>
							<Label htmlFor="endAt">End</Label>
							<Input
								id="endAt"
								name="endAt"
								type="datetime-local"
								required
							/>
						</div>
						<div>
							<Label htmlFor="notes">Order notes</Label>
							<Input id="notes" name="notes" />
						</div>
						<Button type="submit" className="w-full">
							Book
						</Button>
					</form>
				</DialogContent>
			</Dialog>
		</div>
	);
}
