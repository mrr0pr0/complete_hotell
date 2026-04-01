import { NextResponse } from "next/server";
import { z } from "zod";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { hotelReservations } from "@/db/schema";
import { requireAuth } from "@/lib/api/guards";
import { hasHotelOverlap } from "@/lib/queries/overlaps";

const postSchema = z.object({
  roomId: z.string().uuid(),
  guestName: z.string().min(1),
  guestEmail: z.string().email(),
  checkIn: z.string().datetime(),
  checkOut: z.string().datetime(),
  status: z
    .enum([
      "pending",
      "confirmed",
      "checked_in",
      "checked_out",
      "cancelled",
    ])
    .optional(),
  totalAmount: z.union([z.string(), z.number()]),
  notes: z.string().nullable().optional(),
});

export async function GET() {
  const { session, response } = await requireAuth();
  if (response) return response;
  void session;

  const rows = await db
    .select()
    .from(hotelReservations)
    .orderBy(desc(hotelReservations.checkIn));
  return NextResponse.json({ reservations: rows });
}

export async function POST(req: Request) {
  const { session, response } = await requireAuth();
  if (response) return response;
  void session;

  const json = await req.json().catch(() => null);
  const parsed = postSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const b = parsed.data;
  const checkIn = new Date(b.checkIn);
  const checkOut = new Date(b.checkOut);
  if (checkOut <= checkIn) {
    return NextResponse.json({ error: "Invalid date range" }, { status: 400 });
  }
  const overlap = await hasHotelOverlap(b.roomId, checkIn, checkOut);
  if (overlap) {
    return NextResponse.json(
      { error: "Room not available for these dates" },
      { status: 409 }
    );
  }
  const [row] = await db
    .insert(hotelReservations)
    .values({
      roomId: b.roomId,
      guestName: b.guestName,
      guestEmail: b.guestEmail,
      checkIn,
      checkOut,
      status: b.status ?? "pending",
      totalAmount: String(b.totalAmount),
      notes: b.notes ?? null,
    })
    .returning();
  return NextResponse.json({ reservation: row }, { status: 201 });
}
