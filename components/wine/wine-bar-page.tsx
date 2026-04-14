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

type Wine = {
	id: string;
	name: string;
	region: string;
	vintage: number | null;
	pricePerBottle: string;
	stock: number;
	category: string;
};
type Ev = {
	id: string;
	title: string;
	startsAt: string;
	endsAt: string;
	capacity: number;
	pricePerGuest: string;
};

export function WineBarPage() {
	const [wines, setWines] = React.useState<Wine[]>([]);
	const [events, setEvents] = React.useState<Ev[]>([]);
	const [open, setOpen] = React.useState(false);

	const load = React.useCallback(async () => {
		const [w, e] = await Promise.all([
			fetch('/api/wines').then((x) => x.json()),
			fetch('/api/wine-events').then((x) => x.json()),
		]);
		setWines(w.wines ?? []);
		setEvents(e.events ?? []);
	}, []);

	React.useEffect(() => {
		void load();
	}, [load]);

	async function onSubmit(
		e: React.FormEvent<HTMLFormElement>,
	) {
		e.preventDefault();
		const fd = new FormData(e.currentTarget);
		await fetch('/api/wine-events', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				title: String(fd.get('title')),
				description: String(fd.get('desc') || ''),
				startsAt: new Date(
					String(fd.get('startsAt')),
				).toISOString(),
				endsAt: new Date(
					String(fd.get('endsAt')),
				).toISOString(),
				capacity: Number(fd.get('capacity')),
				pricePerGuest: String(fd.get('price') ?? 0),
			}),
		});
		setOpen(false);
		void load();
	}

	return (
		<div className="space-y-6">
			<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<h1 className="text-2xl font-semibold">
						Wine bar
					</h1>
					<p className="text-sm text-zinc-500">
						Cellar and tastings
					</p>
				</div>
				<Button type="button" onClick={() => setOpen(true)}>
					<Plus className="mr-2 h-4 w-4" /> Wine event
				</Button>
			</div>

			<div className="grid gap-6 lg:grid-cols-2">
				<Card>
					<CardHeader>
						<CardTitle>Wines</CardTitle>
					</CardHeader>
					<CardContent className="space-y-2">
						{wines.map((w, i) => (
							<motion.div
								key={w.id}
								initial={{ opacity: 0, y: 6 }}
								animate={{ opacity: 1, y: 0 }}
								transition={{ delay: i * 0.02 }}
								className="flex items-center justify-between rounded-lg border border-zinc-100 p-3 text-sm dark:border-zinc-800"
							>
								<div>
									<p className="font-medium">{w.name}</p>
									<p className="text-xs text-zinc-500">
										{w.region}{' '}
										{w.vintage ? `· ${w.vintage}` : ''}
									</p>
								</div>
								<div className="text-right">
									<p className="font-semibold">
										${w.pricePerBottle}
									</p>
									<Badge>Stock {w.stock}</Badge>
								</div>
							</motion.div>
						))}
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle>Events</CardTitle>
					</CardHeader>
					<CardContent className="space-y-2 text-sm">
						{events.map((ev) => (
							<div
								key={ev.id}
								className="rounded-lg border border-zinc-100 p-3 dark:border-zinc-800"
							>
								<p className="font-medium">{ev.title}</p>
								<p className="text-xs text-zinc-500">
									{new Date(ev.startsAt).toLocaleString()} —
									cap {ev.capacity}
								</p>
								<p className="text-xs">
									${ev.pricePerGuest} / guest
								</p>
							</div>
						))}
					</CardContent>
				</Card>
			</div>

			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent>
					<DialogTitle>New wine event</DialogTitle>
					<form
						onSubmit={onSubmit}
						className="space-y-3 pt-2"
					>
						<div>
							<Label htmlFor="title">Title</Label>
							<Input id="title" name="title" required />
						</div>
						<div>
							<Label htmlFor="desc">Description</Label>
							<Input id="desc" name="desc" />
						</div>
						<div>
							<Label htmlFor="startsAt">Starts</Label>
							<Input
								id="startsAt"
								name="startsAt"
								type="datetime-local"
								required
							/>
						</div>
						<div>
							<Label htmlFor="endsAt">Ends</Label>
							<Input
								id="endsAt"
								name="endsAt"
								type="datetime-local"
								required
							/>
						</div>
						<div>
							<Label htmlFor="capacity">Capacity</Label>
							<Input
								id="capacity"
								name="capacity"
								type="number"
								required
							/>
						</div>
						<div>
							<Label htmlFor="price">Price / guest</Label>
							<Input id="price" name="price" />
						</div>
						<Button type="submit" className="w-full">
							Create
						</Button>
					</form>
				</DialogContent>
			</Dialog>
		</div>
	);
}
