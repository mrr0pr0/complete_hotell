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

type Car = {
	id: string;
	make: string;
	model: string;
	year: number;
	dailyRate: string;
	status: string;
};
type Rental = {
	id: string;
	carId: string;
	guestName: string;
	startAt: string;
	endAt: string;
	status: string;
	totalAmount: string;
};

export function CarRentalPage() {
	const [cars, setCars] = React.useState<Car[]>([]);
	const [rentals, setRentals] = React.useState<Rental[]>(
		[],
	);
	const [open, setOpen] = React.useState(false);

	const load = React.useCallback(async () => {
		const [c, r] = await Promise.all([
			fetch('/api/cars').then((x) => x.json()),
			fetch('/api/rentals').then((x) => x.json()),
		]);
		setCars(c.cars ?? []);
		setRentals(r.rentals ?? []);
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
		const start = new Date(String(fd.get('startAt')));
		const end = new Date(String(fd.get('endAt')));
		const days = Math.max(
			1,
			Math.ceil(
				(end.getTime() - start.getTime()) / 86400000,
			),
		);
		const car = cars.find(
			(c) => c.id === String(fd.get('carId')),
		);
		const rate = car ? Number(car.dailyRate) : 0;
		await fetch('/api/rentals', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				carId: String(fd.get('carId')),
				guestName: String(fd.get('guestName')),
				guestEmail: String(fd.get('email') || ''),
				startAt: start.toISOString(),
				endAt: end.toISOString(),
				totalAmount: String(rate * days),
				status: 'pending',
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
						Car rental
					</h1>
					<p className="text-sm text-zinc-500">
						Fleet and rentals
					</p>
				</div>
				<Button type="button" onClick={() => setOpen(true)}>
					<Plus className="mr-2 h-4 w-4" /> New rental
				</Button>
			</div>

			<div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
				{cars.map((c, i) => (
					<motion.div
						key={c.id}
						initial={{ opacity: 0, y: 8 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ delay: i * 0.04 }}
					>
						<Card>
							<CardHeader>
								<CardTitle className="text-base">
									{c.make} {c.model}
								</CardTitle>
								<p className="text-xs text-zinc-500">
									{c.year}
								</p>
							</CardHeader>
							<CardContent className="flex items-center justify-between">
								<span className="text-lg font-semibold">
									${c.dailyRate}/day
								</span>
								<Badge>{c.status}</Badge>
							</CardContent>
						</Card>
					</motion.div>
				))}
			</div>

			<Card>
				<CardHeader>
					<CardTitle>Rentals</CardTitle>
				</CardHeader>
				<CardContent className="space-y-2 text-sm">
					{rentals.map((r) => (
						<div
							key={r.id}
							className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-100 p-3 dark:border-zinc-800"
						>
							<span className="font-medium">
								{r.guestName}
							</span>
							<span className="text-zinc-500">
								{new Date(r.startAt).toLocaleDateString()} –{' '}
								{new Date(r.endAt).toLocaleDateString()}
							</span>
							<Badge>{r.status}</Badge>
							<span>${r.totalAmount}</span>
						</div>
					))}
				</CardContent>
			</Card>

			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent>
					<DialogTitle>Create rental</DialogTitle>
					<form
						onSubmit={onSubmit}
						className="space-y-3 pt-2"
					>
						<div>
							<Label htmlFor="carId">Vehicle</Label>
							<select
								id="carId"
								name="carId"
								required
								className="flex h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm dark:border-zinc-700 dark:bg-zinc-950"
							>
								{cars.map((c) => (
									<option key={c.id} value={c.id}>
										{c.make} {c.model}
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
							<Label htmlFor="email">Email</Label>
							<Input id="email" name="email" type="email" />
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
						<Button type="submit" className="w-full">
							Save
						</Button>
					</form>
				</DialogContent>
			</Dialog>
		</div>
	);
}
