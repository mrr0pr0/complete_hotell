'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { Plus, Pencil } from 'lucide-react';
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
import { ExportPdfButton } from '@/components/pdf/export-pdf-button';
import {
	Dialog,
	DialogContent,
	DialogTitle,
} from '@/components/ui/dialog';

type Room = {
	id: string;
	number: string;
	floor: number;
	type: string;
	pricePerNight: string;
	status: string;
};

type Reservation = {
	id: string;
	roomId: string;
	guestName: string;
	guestEmail: string;
	checkIn: string;
	checkOut: string;
	status: string;
	totalAmount: string;
};

export function HotelPage() {
	const [rooms, setRooms] = React.useState<Room[]>([]);
	const [reservations, setReservations] = React.useState<
		Reservation[]
	>([]);
	const [roomOpen, setRoomOpen] = React.useState(false);
	const [resOpen, setResOpen] = React.useState(false);
	const [editRoom, setEditRoom] =
		React.useState<Room | null>(null);
	const pdfRef = React.useRef<HTMLDivElement>(null);

	const load = React.useCallback(async () => {
		const [r1, r2] = await Promise.all([
			fetch('/api/hotel/rooms').then((r) => r.json()),
			fetch('/api/hotel/reservations').then((r) =>
				r.json(),
			),
		]);
		setRooms(r1.rooms ?? []);
		setReservations(r2.reservations ?? []);
	}, []);

	React.useEffect(() => {
		void load();
		const t = setInterval(() => void load(), 60000);
		return () => clearInterval(t);
	}, [load]);

	async function saveRoom(
		e: React.FormEvent<HTMLFormElement>,
	) {
		e.preventDefault();
		const fd = new FormData(e.currentTarget);
		const body = {
			number: String(fd.get('number')),
			floor: Number(fd.get('floor')),
			type: String(fd.get('type')),
			pricePerNight: String(fd.get('price')),
			status: String(fd.get('status')),
		};
		const url = editRoom
			? `/api/hotel/rooms/${editRoom.id}`
			: '/api/hotel/rooms';
		await fetch(url, {
			method: editRoom ? 'PATCH' : 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(body),
		});
		setRoomOpen(false);
		setEditRoom(null);
		void load();
	}

	async function saveRes(
		e: React.FormEvent<HTMLFormElement>,
	) {
		e.preventDefault();
		const fd = new FormData(e.currentTarget);
		await fetch('/api/hotel/reservations', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				roomId: String(fd.get('roomId')),
				guestName: String(fd.get('guestName')),
				guestEmail: String(fd.get('guestEmail')),
				checkIn: new Date(
					String(fd.get('checkIn')),
				).toISOString(),
				checkOut: new Date(
					String(fd.get('checkOut')),
				).toISOString(),
				totalAmount: String(fd.get('total')),
				status: 'confirmed',
			}),
		});
		setResOpen(false);
		void load();
	}

	return (
		<div className="space-y-6">
			<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<h1 className="text-2xl font-semibold">Hotel</h1>
					<p className="text-sm text-zinc-500">
						Rooms and reservations
					</p>
				</div>
				<div className="flex flex-wrap gap-2">
					<Button
						type="button"
						onClick={() => {
							setEditRoom(null);
							setRoomOpen(true);
						}}
					>
						<Plus className="mr-2 h-4 w-4" /> Room
					</Button>
					<Button
						type="button"
						variant="outline"
						onClick={() => setResOpen(true)}
					>
						New booking
					</Button>
					<ExportPdfButton
						targetRef={pdfRef}
						filename="booking-confirmations.pdf"
						label="Export PDF"
					/>
				</div>
			</div>

			<div
				ref={pdfRef}
				className="space-y-6 rounded-xl bg-white p-4 text-zinc-900"
			>
				<h2 className="text-lg font-semibold">
					Booking confirmations snapshot
				</h2>
				<table className="w-full text-left text-sm">
					<thead>
						<tr className="border-b">
							<th className="py-2">Guest</th>
							<th>Room</th>
							<th>Stay</th>
							<th>Status</th>
						</tr>
					</thead>
					<tbody>
						{reservations.slice(0, 12).map((r) => (
							<tr
								key={r.id}
								className="border-b border-zinc-100"
							>
								<td className="py-2">{r.guestName}</td>
								<td>
									{rooms.find((x) => x.id === r.roomId)
										?.number ?? r.roomId}
								</td>
								<td>
									{new Date(r.checkIn).toLocaleDateString()}{' '}
									–{' '}
									{new Date(
										r.checkOut,
									).toLocaleDateString()}
								</td>
								<td>{r.status}</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>

			<div className="grid gap-6 lg:grid-cols-2">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between">
						<CardTitle>Rooms</CardTitle>
					</CardHeader>
					<CardContent className="space-y-3">
						{rooms.map((r, i) => (
							<motion.div
								key={r.id}
								initial={{ opacity: 0, y: 6 }}
								animate={{ opacity: 1, y: 0 }}
								transition={{ delay: i * 0.02 }}
								className="flex items-center justify-between rounded-lg border border-zinc-100 p-3 dark:border-zinc-800"
							>
								<div>
									<p className="font-medium">
										#{r.number} · {r.type}
									</p>
									<p className="text-xs text-zinc-500">
										Floor {r.floor} · ${r.pricePerNight}
										/night
									</p>
								</div>
								<div className="flex items-center gap-2">
									<Badge>{r.status}</Badge>
									<Button
										type="button"
										size="sm"
										variant="ghost"
										onClick={() => {
											setEditRoom(r);
											setRoomOpen(true);
										}}
									>
										<Pencil className="h-4 w-4" />
									</Button>
								</div>
							</motion.div>
						))}
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle>Reservations</CardTitle>
					</CardHeader>
					<CardContent className="max-h-[480px] space-y-2 overflow-auto text-sm">
						{reservations.map((r) => (
							<div
								key={r.id}
								className="rounded-lg border border-zinc-100 p-3 dark:border-zinc-800"
							>
								<p className="font-medium">{r.guestName}</p>
								<p className="text-xs text-zinc-500">
									{new Date(r.checkIn).toLocaleString()} →{' '}
									{new Date(r.checkOut).toLocaleString()}
								</p>
								<p className="text-xs">${r.totalAmount}</p>
							</div>
						))}
					</CardContent>
				</Card>
			</div>

			<Dialog open={roomOpen} onOpenChange={setRoomOpen}>
				<DialogContent>
					<DialogTitle>
						{editRoom ? 'Edit room' : 'New room'}
					</DialogTitle>
					<form
						onSubmit={saveRoom}
						className="space-y-3 pt-2"
					>
						<div>
							<Label htmlFor="number">Number</Label>
							<Input
								id="number"
								name="number"
								defaultValue={editRoom?.number}
								required
							/>
						</div>
						<div>
							<Label htmlFor="floor">Floor</Label>
							<Input
								id="floor"
								name="floor"
								type="number"
								defaultValue={editRoom?.floor ?? 1}
								required
							/>
						</div>
						<div>
							<Label htmlFor="type">Type</Label>
							<Input
								id="type"
								name="type"
								defaultValue={editRoom?.type}
								required
							/>
						</div>
						<div>
							<Label htmlFor="price">Price / night</Label>
							<Input
								id="price"
								name="price"
								defaultValue={editRoom?.pricePerNight}
								required
							/>
						</div>
						<div>
							<Label htmlFor="status">Status</Label>
							<select
								id="status"
								name="status"
								defaultValue={
									editRoom?.status ?? 'available'
								}
								className="flex h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm dark:border-zinc-700 dark:bg-zinc-950"
							>
								<option value="available">available</option>
								<option value="occupied">occupied</option>
								<option value="maintenance">
									maintenance
								</option>
							</select>
						</div>
						<Button type="submit" className="w-full">
							Save
						</Button>
					</form>
				</DialogContent>
			</Dialog>

			<Dialog open={resOpen} onOpenChange={setResOpen}>
				<DialogContent>
					<DialogTitle>New reservation</DialogTitle>
					<form
						onSubmit={saveRes}
						className="space-y-3 pt-2"
					>
						<div>
							<Label htmlFor="roomId">Room</Label>
							<select
								id="roomId"
								name="roomId"
								required
								className="flex h-10 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm dark:border-zinc-700 dark:bg-zinc-950"
							>
								{rooms.map((r) => (
									<option key={r.id} value={r.id}>
										{r.number} — {r.type}
									</option>
								))}
							</select>
						</div>
						<div>
							<Label htmlFor="guestName">Guest name</Label>
							<Input
								id="guestName"
								name="guestName"
								required
							/>
						</div>
						<div>
							<Label htmlFor="guestEmail">
								Guest email
							</Label>
							<Input
								id="guestEmail"
								name="guestEmail"
								type="email"
								required
							/>
						</div>
						<div>
							<Label htmlFor="checkIn">Check-in</Label>
							<Input
								id="checkIn"
								name="checkIn"
								type="datetime-local"
								required
							/>
						</div>
						<div>
							<Label htmlFor="checkOut">Check-out</Label>
							<Input
								id="checkOut"
								name="checkOut"
								type="datetime-local"
								required
							/>
						</div>
						<div>
							<Label htmlFor="total">Total</Label>
							<Input id="total" name="total" required />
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
