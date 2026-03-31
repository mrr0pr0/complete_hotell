import 'dotenv/config';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import bcrypt from 'bcryptjs';
import {
	rooms,
	hotelReservations,
	restaurantTables,
	tableReservations,
	cars,
	carRentals,
	spaAppointments,
	wines,
	wineEvents,
	eventBookings,
	staff,
	staffShifts,
	tasks,
	transactions,
	invoices,
} from '../db/schema';

const url = process.env.DATABASE_URL;
if (!url) {
	console.error('Set DATABASE_URL in .env.local');
	process.exit(1);
}

const sql = neon(url);
const db = drizzle(sql);

const hash = (p: string) => bcrypt.hashSync(p, 10);
const DEMO_PW =
	process.env.DEMO_ADMIN_PASSWORD ?? 'demo123';

async function main() {
	console.log('Seeding…');

	const [admin] = await db
		.insert(staff)
		.values({
			name: 'James Whitmore',
			email: 'admin@hospitality.group',
			passwordHash: hash(DEMO_PW),
			role: 'admin',
			department: 'Executive',
		})
		.returning({ id: staff.id });

	const [mgr] = await db
		.insert(staff)
		.values({
			name: 'Sarah Mitchell',
			email: 'manager@hospitality.group',
			passwordHash: hash(DEMO_PW),
			role: 'manager',
			department: 'Operations',
		})
		.returning({ id: staff.id });

	const [fin] = await db
		.insert(staff)
		.values({
			name: 'Oliver Hughes',
			email: 'finance@hospitality.group',
			passwordHash: hash(DEMO_PW),
			role: 'finance',
			department: 'Finance',
		})
		.returning({ id: staff.id });

	const staffRows = await db
		.insert(staff)
		.values([
			{
				name: 'Emma Collins',
				email: 'frontdesk@hospitality.group',
				passwordHash: hash(DEMO_PW),
				role: 'staff',
				department: 'Front Desk',
			},
			{
				name: 'Daniel Brooks',
				email: 'concierge@hospitality.group',
				passwordHash: hash(DEMO_PW),
				role: 'staff',
				department: 'Concierge',
			},
			{
				name: 'Victoria Hayes',
				email: 'spa@hospitality.group',
				passwordHash: hash(DEMO_PW),
				role: 'staff',
				department: 'Spa',
			},
		])
		.returning();

	const allStaffIds = [
		admin!.id,
		mgr!.id,
		fin!.id,
		...staffRows.map((s) => s.id),
	];

	const roomTypes = [
		'Deluxe King',
		'Executive Suite',
		'Garden View',
		'Penthouse',
		'Classic Double',
	];
	const statuses = [
		'available',
		'occupied',
		'maintenance',
	] as const;
	const roomIns = [];
	for (let i = 1; i <= 23; i++) {
		const price = 120 + Math.floor(Math.random() * 331);
		roomIns.push({
			number: `${100 + i}`,
			floor: 1 + Math.floor((i - 1) / 8),
			type: roomTypes[i % roomTypes.length]!,
			pricePerNight: String(price),
			status: statuses[i % 3]!,
			amenities: ['Wi‑Fi', 'Nespresso', 'Smart TV'],
		});
	}
	const roomRows = await db
		.insert(rooms)
		.values(roomIns)
		.returning();

	const now = new Date();
	const addDays = (d: Date, n: number) =>
		new Date(d.getTime() + n * 86400000);

	const guestFirst = [
		'William',
		'Charlotte',
		'Henry',
		'Amelia',
		'Thomas',
		'Sophie',
		'George',
		'Isla',
	];
	const guestLast = [
		'Anderson',
		'Bennett',
		'Carter',
		'Davies',
		'Edwards',
		'Foster',
		'Grayson',
		'Harper',
	];

	for (let i = 0; i < 18; i++) {
		const r = roomRows[i % roomRows.length]!;
		const checkIn = addDays(now, -5 + (i % 10));
		const checkOut = addDays(checkIn, 2 + (i % 4));
		const st = (
			[
				'pending',
				'confirmed',
				'checked_in',
				'checked_out',
				'cancelled',
			] as const
		)[i % 5]!;
		await db.insert(hotelReservations).values({
			roomId: r.id,
			guestName: `${guestFirst[i % 8]} ${guestLast[i % 8]}`,
			guestEmail: `guest${i}@email.com`,
			checkIn,
			checkOut,
			status: st,
			totalAmount: String(
				Number(r.pricePerNight) *
					(2 + (i % 3)) *
					(st === 'cancelled' ? 0.5 : 1),
			),
			notes: i % 4 === 0 ? 'Late checkout requested' : null,
		});
	}

	const tableIns = [];
	for (let t = 1; t <= 12; t++) {
		tableIns.push({
			label: `T-${t}`,
			capacity: 2 + (t % 5),
			zone:
				t % 3 === 0
					? 'terrace'
					: t % 2 === 0
						? 'lounge'
						: 'main',
		});
	}
	const tableRows = await db
		.insert(restaurantTables)
		.values(tableIns)
		.returning();

	for (let i = 0; i < 14; i++) {
		const tbl = tableRows[i % tableRows.length]!;
		const start = addDays(now, i % 7);
		start.setHours(18 + (i % 3), 0, 0, 0);
		const end = new Date(start.getTime() + 90 * 60000);
		await db.insert(tableReservations).values({
			tableId: tbl.id,
			guestName: `${guestFirst[(i + 2) % 8]} ${guestLast[(i + 3) % 8]}`,
			partySize: 2 + (i % 4),
			startAt: start,
			endAt: end,
			status: (
				[
					'pending',
					'confirmed',
					'seated',
					'completed',
					'cancelled',
				] as const
			)[i % 5]!,
			orderNotes:
				i % 3 === 0 ? 'Allergies: shellfish' : null,
			orderSummary:
				i % 2 === 0
					? {
							courses: ['amuse', 'main', 'dessert'],
							winePairing: true,
						}
					: { starter: 'Tuna tartare' },
		});
	}

	const carMakes = [
		['Mercedes-Benz', 'S-Class', 2024],
		['BMW', '7 Series', 2023],
		['Audi', 'A8', 2024],
		['Porsche', 'Panamera', 2023],
		['Lexus', 'LS', 2024],
		['Jaguar', 'XJ', 2022],
		['Range Rover', 'Autobiography', 2024],
		['Bentley', 'Flying Spur', 2023],
		['Rolls-Royce', 'Ghost', 2024],
	];
	const carStatuses = [
		'available',
		'rented',
		'maintenance',
	] as const;
	const carRows = await db
		.insert(cars)
		.values(
			carMakes.map(([make, model, year], i) => ({
				make: make as string,
				model: model as string,
				year: year as number,
				dailyRate: String(180 + i * 35),
				status: carStatuses[i % 3]!,
				color: ['Black', 'Silver', 'Pearl White'][i % 3]!,
				licensePlate: `HG-${100 + i}`,
			})),
		)
		.returning();

	for (let i = 0; i < 10; i++) {
		const c = carRows[i % carRows.length]!;
		const start = addDays(now, -2 + (i % 5));
		const end = addDays(start, 2 + (i % 3));
		await db.insert(carRentals).values({
			carId: c.id,
			guestName: `${guestFirst[i % 8]} ${guestLast[(i + 4) % 8]}`,
			guestEmail: `drive${i}@email.com`,
			startAt: start,
			endAt: end,
			status: (
				[
					'pending',
					'active',
					'completed',
					'cancelled',
				] as const
			)[i % 4]!,
			totalAmount: String(180 * (2 + (i % 3))),
		});
	}

	const wineData = [
		[
			'Dom Pérignon',
			'Champagne',
			2012,
			320,
			24,
			'Sparkling',
		],
		['Screaming Eagle', 'Napa Valley', 2018, 850, 6, 'Red'],
		['Opus One', 'Napa Valley', 2019, 420, 12, 'Red'],
		['Château Margaux', 'Bordeaux', 2015, 680, 8, 'Red'],
		[
			'Krug Grande Cuvée',
			'Champagne',
			null,
			280,
			18,
			'Sparkling',
		],
		[
			'Penfolds Grange',
			'South Australia',
			2017,
			750,
			5,
			'Red',
		],
		['Sassicaia', 'Tuscany', 2019, 290, 14, 'Red'],
		['Cloudy Bay', 'Marlborough', 2023, 42, 40, 'White'],
		['Kistler Chardonnay', 'Sonoma', 2021, 95, 20, 'White'],
		[
			'Vega Sicilia Único',
			'Ribera del Duero',
			2010,
			520,
			4,
			'Red',
		],
		[
			'Salon Blanc de Blancs',
			'Champagne',
			2012,
			480,
			7,
			'Sparkling',
		],
		['Harlan Estate', 'Napa Valley', 2016, 980, 3, 'Red'],
	];

	const wineRows = await db
		.insert(wines)
		.values(
			wineData.map(
				([
					name,
					region,
					vintage,
					price,
					stock,
					category,
				]) => ({
					name: name as string,
					region: region as string,
					vintage: vintage as number | null,
					pricePerBottle: String(price),
					stock: stock as number,
					category: category as string,
				}),
			),
		)
		.returning();

	const eventRows = [];
	for (let e = 0; e < 6; e++) {
		const start = addDays(now, e * 5 - 3);
		start.setHours(19, 0, 0, 0);
		const end = new Date(start.getTime() + 2 * 3600000);
		const [row] = await db
			.insert(wineEvents)
			.values({
				title: `Tasting: ${wineRows[e % wineRows.length]!.name}`,
				description: 'Curated flight with sommelier notes.',
				startsAt: start,
				endsAt: end,
				capacity: 16 + e * 2,
				pricePerGuest: String(85 + e * 10),
			})
			.returning();
		eventRows.push(row!);
	}

	for (let i = 0; i < 12; i++) {
		const ev = eventRows[i % eventRows.length]!;
		await db.insert(eventBookings).values({
			wineEventId: ev.id,
			guestName: `${guestFirst[i % 8]} ${guestLast[i % 8]}`,
			partySize: 1 + (i % 4),
			status: (
				[
					'pending',
					'confirmed',
					'attended',
					'cancelled',
				] as const
			)[i % 4]!,
		});
	}

	const spaStaff = allStaffIds.filter(Boolean);
	const services = [
		'Deep Tissue Massage',
		'Hot Stone Therapy',
		'Facial Renewal',
		'Couples Retreat',
		'Aromatherapy',
	];
	for (let i = 0; i < 15; i++) {
		const day = addDays(now, (i % 10) - 2);
		day.setHours(10 + (i % 6), (i % 2) * 30, 0, 0);
		await db.insert(spaAppointments).values({
			guestName: `${guestFirst[(i + 1) % 8]} ${guestLast[(i + 2) % 8]}`,
			service: services[i % services.length]!,
			staffId: spaStaff[i % spaStaff.length]!,
			startAt: day,
			durationMinutes: 60 + (i % 3) * 15,
			status: (
				[
					'scheduled',
					'in_progress',
					'completed',
					'cancelled',
					'no_show',
				] as const
			)[i % 5]!,
			notes: i % 4 === 0 ? 'Prefers firm pressure' : null,
		});
	}

	for (const s of allStaffIds) {
		for (let wd = 1; wd <= 5; wd++) {
			await db.insert(staffShifts).values({
				staffId: s,
				weekday: wd,
				startTime: '09:00',
				endTime: '17:00',
			});
		}
	}

	const taskAssignees = allStaffIds;
	const taskStatuses = [
		'todo',
		'in_progress',
		'review',
		'done',
	] as const;
	for (let i = 0; i < 20; i++) {
		await db.insert(tasks).values({
			title: `Task ${i + 1}: ${['Inventory', 'VIP prep', 'Audit', 'Training'][i % 4]}`,
			description: 'Standard operations checklist item.',
			assigneeId: taskAssignees[i % taskAssignees.length]!,
			status: taskStatuses[i % 4]!,
			priority: (
				['low', 'medium', 'high', 'urgent'] as const
			)[i % 4]!,
			dueDate: addDays(now, (i % 14) - 3),
		});
	}

	for (let i = 0; i < 25; i++) {
		await db.insert(transactions).values({
			type: (
				[
					'payment',
					'refund',
					'adjustment',
					'deposit',
				] as const
			)[i % 4]!,
			amount: String(50 + i * 37),
			category: [
				'rooms',
				'spa',
				'dining',
				'events',
				'cars',
			][i % 5]!,
			description: `Transaction ref #${1000 + i}`,
			referenceType:
				i % 3 === 0 ? 'hotel_reservation' : null,
			referenceId: null,
		});
	}

	for (let i = 0; i < 12; i++) {
		const num = `INV-2026-${1000 + i}`;
		await db.insert(invoices).values({
			invoiceNumber: num,
			guestName: `${guestFirst[i % 8]} ${guestLast[i % 8]}`,
			guestEmail: `invoice${i}@email.com`,
			lineItems: [
				{ description: 'Room stay', amount: '1200.00' },
				{ description: 'Resort fee', amount: '150.00' },
			],
			subtotal: '1350.00',
			tax: '108.00',
			total: '1458.00',
			status: (
				[
					'draft',
					'sent',
					'paid',
					'overdue',
					'void',
				] as const
			)[i % 5]!,
			dueDate: addDays(now, 7 + i),
			paidAt: i % 3 === 0 ? addDays(now, -1) : null,
		});
	}

	console.log('Seed complete.');
	console.log(
		'Login with admin@hospitality.group /',
		DEMO_PW,
	);
}

main().catch((e) => {
	console.error(e);
	process.exit(1);
});
