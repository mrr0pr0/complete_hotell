import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { hotelReservations } from "@/db/schema";
import { requireAuth } from "@/lib/api/guards";
import { hasHotelOverlap } from "@/lib/queries/overlaps";

const patchSchema = z.object({
  roomId: z.string().uuid().optional(),
  guestName: z.string().min(1).optional(),
  guestEmail: z.string().email().optional(),
  checkIn: z.string().datetime().optional(),
  checkOut: z.string().datetime().optional(),
  status: z
    .enum([
      "pending",
      "confirmed",
      "checked_in",
      "checked_out",
      "cancelled",
    ])
    .optional(),
  totalAmount: z.union([z.string(), z.number()]).optional(),
  notes: z.string().nullable().optional(),
});

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const { session, response } = await requireAuth();
  if (response) return response;
  void session;
  const { id } = await ctx.params;
  const [row] = await db
    .select()
    .from(hotelReservations)
    .where(eq(hotelReservations.id, id))
    .limit(1);
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ reservation: row });
}

export async function PATCH(req: Request, ctx: Ctx) {
  const { session, response } = await requireAuth();
  if (response) return response;
  void session;
  const { id } = await ctx.params;
  const [existing] = await db
    .select()
    .from(hotelReservations)
    .where(eq(hotelReservations.id, id))
    .limit(1);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const json = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const b = parsed.data;
  const roomId = b.roomId ?? existing.roomId;
  const checkIn = b.checkIn ? new Date(b.checkIn) : existing.checkIn;
  const checkOut = b.checkOut ? new Date(b.checkOut) : existing.checkOut;
  if (checkOut <= checkIn) {
    return NextResponse.json({ error: "Invalid date range" }, { status: 400 });
  }
  const nextStatus = b.status ?? existing.status;
  const datesChanged = Boolean(b.checkIn || b.checkOut || b.roomId);
  if (datesChanged && nextStatus !== "cancelled") {
    const overlap = await hasHotelOverlap(roomId, checkIn, checkOut, id);
    if (overlap) {
      return NextResponse.json(
        { error: "Room not available for these dates" },
        { status: 409 }
      );
    }
  }

  const [row] = await db
    .update(hotelReservations)
    .set({
      roomId,
      guestName: b.guestName ?? existing.guestName,
      guestEmail: b.guestEmail ?? existing.guestEmail,
      checkIn,
      checkOut,
      status: b.status ?? existing.status,
      totalAmount:
        b.totalAmount !== undefined
          ? String(b.totalAmount)
          : existing.totalAmount,
      notes: b.notes !== undefined ? b.notes : existing.notes,
    })
    .where(eq(hotelReservations.id, id))
    .returning();
  return NextResponse.json({ reservation: row });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const { session, response } = await requireAuth();
  if (response) return response;
  void session;
  const { id } = await ctx.params;
  const [row] = await db
    .delete(hotelReservations)
    .where(eq(hotelReservations.id, id))
    .returning();
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
