'use client';

import * as React from 'react';
import {
	format,
	startOfWeek,
	addDays,
	isSameDay,
} from 'date-fns';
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

type Appt = {
	id: string;
	guestName: string;
	service: string;
	startAt: string;
	durationMinutes: number;
	status: string;
};

export function SpaPage() {
	const [items, setItems] = React.useState<Appt[]>([]);
	const [open, setOpen] = React.useState(false);
	const [weekStart, setWeekStart] = React.useState(() =>
		startOfWeek(new Date(), { weekStartsOn: 1 }),
	);

	const load = React.useCallback(async () => {
		const r = await fetch('/api/spa/appointments').then(
			(x) => x.json(),
		);
		setItems(r.appointments ?? []);
	}, []);

	React.useEffect(() => {
		void load();
		const i = setInterval(() => void load(), 45000);
		return () => clearInterval(i);
	}, [load]);

	const weekDays = Array.from({ length: 7 }, (_, i) =>
		addDays(weekStart, i),
	);

	async function onSubmit(
		e: React.FormEvent<HTMLFormElement>,
	) {
		e.preventDefault();
		const fd = new FormData(e.currentTarget);
		await fetch('/api/spa/appointments', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				guestName: String(fd.get('guestName')),
				service: String(fd.get('service')),
				startAt: new Date(
					String(fd.get('startAt')),
				).toISOString(),
				durationMinutes: Number(fd.get('duration') ?? 60),
				status: 'scheduled',
			}),
		});
		setOpen(false);
		void load();
	}

	return (
		<div className="space-y-6">
			<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<h1 className="text-2xl font-semibold">Spa</h1>
					<p className="text-sm text-zinc-500">
						Weekly schedule
					</p>
				</div>
				<div className="flex gap-2">
					<Button
						type="button"
						variant="outline"
						size="sm"
						onClick={() =>
							setWeekStart((w) => addDays(w, -7))
						}
					>
						Prev
					</Button>
					<Button
						type="button"
						variant="outline"
						size="sm"
						onClick={() =>
							setWeekStart((w) => addDays(w, 7))
						}
					>
						Next
					</Button>
					<Button
						type="button"
						onClick={() => setOpen(true)}
					>
						<Plus className="mr-2 h-4 w-4" /> Appointment
					</Button>
				</div>
			</div>

			<div className="grid gap-3 md:grid-cols-7">
				{weekDays.map((d) => {
					const dayAppts = items.filter((a) =>
						isSameDay(new Date(a.startAt), d),
					);
					return (
						<Card
							key={d.toISOString()}
							className="min-h-[200px]"
						>
							<CardHeader className="py-3">
								<CardTitle className="text-sm font-medium">
									{format(d, 'EEE d')}
								</CardTitle>
							</CardHeader>
							<CardContent className="space-y-2 text-xs">
								{dayAppts.map((a) => (
									<motion.div
										key={a.id}
										layout
										className="rounded-md border border-zinc-100 p-2 dark:border-zinc-800"
									>
										<p className="font-medium">
											{format(new Date(a.startAt), 'HH:mm')}
										</p>
										<p>{a.service}</p>
										<Badge className="mt-1">
											{a.status}
										</Badge>
									</motion.div>
								))}
							</CardContent>
						</Card>
					);
				})}
			</div>

			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent>
					<DialogTitle>New appointment</DialogTitle>
					<form
						onSubmit={onSubmit}
						className="space-y-3 pt-2"
					>
						<div>
							<Label htmlFor="guestName">Guest</Label>
							<Input
								id="guestName"
								name="guestName"
								required
							/>
						</div>
						<div>
							<Label htmlFor="service">Service</Label>
							<Input id="service" name="service" required />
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
							<Label htmlFor="duration">
								Duration (min)
							</Label>
							<Input
								id="duration"
								name="duration"
								type="number"
								defaultValue={60}
							/>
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
