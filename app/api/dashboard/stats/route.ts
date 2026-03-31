import { db } from "@/db";
import { hotelReservations, rooms, spaAppointments, transactions } from "@/db/schema";
import { requireAuth } from "@/lib/api/guards";
import { desc, gte, sql } from "drizzle-orm";



export async function GET() {
    const { session, response } = await requireAuth();
    if (response) return response
    void session;

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const [roomCount] = await db
    .select({ count: sql<number>`count(*)::int`})
    .from(rooms)

    const [activeBookings] = await db
    .select({ count: sql<number>`count(*)::int`})
    .from(hotelReservations)
    .where(
        sql`${hotelReservations.status} in ('confirmed','checked_in','pending')`
    );

    const [revenueRow] = await db
        .select({
            total: sql<string>`coalesce(sum(${transactions.amount}), 0)`,
        })
        .from(transactions)
        .where(
            sql`${transactions.type} = 'payment' and ${transactions.createdAt} >= ${thirtyDaysAgo}`
        );

    const revenueByDay = await db
        .select({
            day: sql<string>`date_trunc('day', ${transactions.createdAt})::text`,
            total: sql<string>`coalesce(sum(${transactions.amount}), 0)`,
        })
        .from(transactions)
        .where(
            sql`${transactions.type} = 'payment' and ${transactions.createdAt} >= ${thirtyDaysAgo}`
        )
        .groupBy(sql`date_trunc('day', ${transactions.createdAt})`)
        .orderBy(sql`date_trunc('day', ${transactions.createdAt})`);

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
    .select({ count: sql<number>`count(*)::int`})
    .from(spaAppointments)
    .where(gte(spaAppointments.startAt, new Date( new Date().setHours(0, 0, 0, 0,))));
}