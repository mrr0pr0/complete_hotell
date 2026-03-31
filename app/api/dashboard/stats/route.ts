import { NextResponse } from 'next/server';
import { sql, desc, gte } from 'drizzle-orm';
import { db } from '@/db';
import {
	hotelReservations,
	transactions,
	rooms,
	carRentals,
	spaAppointments,
	tasks,
} from '@/db/schema';
import { requireAuth } from '@/lib/api/guards';

export async function GET() {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;

	const thirtyDaysAgo = new Date();
	thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

	const [roomCount] = await db
		.select({ count: sql<number>`count(*)::int` })
		.from(rooms);

	const [activeBookings] = await db
		.select({ count: sql<number>`count(*)::int` })
		.from(hotelReservations)
		.where(
			sql`${hotelReservations.status} in ('confirmed','checked_in','pending')`,
		);

	const [revenueRow] = await db
		.select({
			total: sql<string>`coalesce(sum(${transactions.amount}), 0)`,
		})
		.from(transactions)
		.where(
			sql`${transactions.type} = 'payment' and ${transactions.createdAt} >= ${thirtyDaysAgo}`,
		);

	const revenueByDay = await db
		.select({
			day: sql<string>`date_trunc('day', ${transactions.createdAt})::text`,
			total: sql<string>`coalesce(sum(${transactions.amount}), 0)`,
		})
		.from(transactions)
		.where(
			sql`${transactions.type} = 'payment' and ${transactions.createdAt} >= ${thirtyDaysAgo}`,
		)
		.groupBy(
			sql`date_trunc('day', ${transactions.createdAt})`,
		)
		.orderBy(
			sql`date_trunc('day', ${transactions.createdAt})`,
		);

	const recentActivity = await db
		.select({
			kind: sql<string>`'transaction'`,
			label: transactions.description,
			at: transactions.createdAt,
			amount: transactions.amount,
		})
		.from(transactions)
		.orderBy(desc(transactions.createdAt))
		.limit(8);

	const [spaToday] = await db
		.select({ count: sql<number>`count(*)::int` })
		.from(spaAppointments)
		.where(
			gte(
				spaAppointments.startAt,
				new Date(new Date().setHours(0, 0, 0, 0)),
			),
		);

	const [rentalsActive] = await db
		.select({ count: sql<number>`count(*)::int` })
		.from(carRentals)
		.where(sql`${carRentals.status} = 'active'`);

	const [tasksOpen] = await db
		.select({ count: sql<number>`count(*)::int` })
		.from(tasks)
		.where(sql`${tasks.status} != 'done'`);

	return NextResponse.json({
		kpis: {
			rooms: roomCount?.count ?? 0,
			activeHotelBookings: activeBookings?.count ?? 0,
			revenue30d: revenueRow?.total ?? '0',
			spaToday: spaToday?.count ?? 0,
			activeRentals: rentalsActive?.count ?? 0,
			openTasks: tasksOpen?.count ?? 0,
		},
		revenueByDay,
		recentActivity,
	});
}
