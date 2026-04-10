"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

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
		<div className="space-y-6"
	)
}