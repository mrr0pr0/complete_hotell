import { db } from '@/db';
import { rooms } from '@/db/schema';
import { requireAuth } from '@/lib/api/guards';
import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import z from 'zod';

const postSchema = z.object({
	number: z.string().min(1),
	floor: z.number().int().optional(),
	type: z.string().min(1),
	pricePerNight: z.string().or(z.number()),
	status: z
		.enum(['available', 'occupied', 'maintenance'])
		.optional(),
	amenities: z.array(z.string()).optional(),
});

export async function GET(req: Request) {
    const { session, response } = await requireAuth();
    if (response) return response;
    void session

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const allowed = ["available", "occupied", "maintenance"] as const;
    const list = 
        status && (allowed as readonly string[]).includes(status)
            ? await db
                    .select()
                    .from(rooms)
                    .where(eq(rooms.status, status as (typeof allowed)[number]))
            : await db.select().from(rooms);
    return NextResponse.json({ rooms: list });
}

export async function POST(req: Request) {
    const { session, response } = await requireAuth();
    if (response) return response;
    void session

    const json = await req.json().catch(() => null);
    const parsed = postSchema.safeParse(json);
    if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    const b = parsed.data;
    const [row] = await db
        .insert(rooms)
        .values({
            number: b.number,
            floor: b.floor ?? 1,
            type: b.type,
            pricePerNight: String(b.pricePerNight),
            status: b.status ?? "available",
            amenities: b.amenities ?? [],
        })
        .returning()
    return NextResponse.json({ room: row} , {status: 201});
}