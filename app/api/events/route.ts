import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/api/guards';
import { z } from 'zod';
import { db } from '@/db';
import { eventBookings, wineEvents } from '@/db/schema';
import { eq, desc } from 'drizzle-orm';

const postSchema = z.object({
	wineEventId: z.string().uuid(),
	guestName: z.string().min(1),
	partySize: z.number().int().positive().optional(),
	status: z.enum(['pending', 'confirmed', 'attended', 'cancelled']).optional(),
});

export async function GET(req: Request) {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const { searchParams } = new URL(req.url);
	const eventId = searchParams.get('wineEventId');
	if (eventId) {
		const rows = await db
			.select({
				booking: eventBookings,
				event: wineEvents,
			})
			.from(eventBookings)
			.innerJoin(wineEvents, eq(eventBookings.wineEventId, wineEvents.id))
			.where(eq(eventBookings.wineEventId, eventId))
			.orderBy(desc(eventBookings.createdAt));
		return NextResponse.json({ bookings: rows });
	}
	const rows = await db
		.select({
			booking: eventBookings,
			event: wineEvents,
		})
		.from(eventBookings)
		.innerJoin(wineEvents, eq(eventBookings.wineEventId, wineEvents.id))
		.orderBy(desc(eventBookings.createdAt));
	return NextResponse.json({ bookings: rows });
}

export async function POST(req: Request) {
    const { session, response } = await requireAuth();
    if (response) return response;
    void session
    const json = await req.json().catch(() => null);
    const parsed = postSchema.safeParse(json)
    if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    const b = parsed.data
    const [ev] = await db
        .select()
        .from(wineEvents)
        .where(eq(wineEvents.id, b.wineEventId))
        .limit(1)
    if (!ev) return NextResponse.json({error: "event not found"}, {status: 404})

    const [row] = await db
        .insert(eventBookings)
        .values({
            wineEventId: b.wineEventId,
            guestName: b.guestName,
            partySize: b.partySize ?? 1,
            status: b.status ?? "pending"
        })
        .returning()
    return NextResponse.json({ booking: row}, {status: 201 });
}