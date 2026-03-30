import { and, eq, gt, lt, ne, not } from "drizzle-orm";
import { db } from "@/db";
import {
  hotelReservations,
  carRentals,
  tableReservations,
  spaAppointments,
} from "@/db/schema";

export async function hasHotelOverlap(
  roomId: string,
  checkIn: Date,
  checkOut: Date,
  excludeId?: string
) {
  const base = and(
    eq(hotelReservations.roomId, roomId),
    ne(hotelReservations.status, "cancelled"),
    lt(hotelReservations.checkIn, checkOut),
    gt(hotelReservations.checkOut, checkIn)
  );
  const q = excludeId
    ? and(base, not(eq(hotelReservations.id, excludeId)))
    : base;
  const rows = await db
    .select({ id: hotelReservations.id })
    .from(hotelReservations)
    .where(q)
    .limit(1);
  return rows.length > 0;
}

export async function hasCarRentalOverlap(
  carId: string,
  startAt: Date,
  endAt: Date,
  excludeId?: string
) {
  const base = and(
    eq(carRentals.carId, carId),
    ne(carRentals.status, "cancelled"),
    lt(carRentals.startAt, endAt),
    gt(carRentals.endAt, startAt)
  );
  const q = excludeId ? and(base, not(eq(carRentals.id, excludeId))) : base;
  const rows = await db
    .select({ id: carRentals.id })
    .from(carRentals)
    .where(q)
    .limit(1);
  return rows.length > 0;
}

export async function hasTableOverlap(
  tableId: string,
  startAt: Date,
  endAt: Date,
  excludeId?: string
) {
  const base = and(
    eq(tableReservations.tableId, tableId),
    ne(tableReservations.status, "cancelled"),
    lt(tableReservations.startAt, endAt),
    gt(tableReservations.endAt, startAt)
  );
  const q = excludeId
    ? and(base, not(eq(tableReservations.id, excludeId)))
    : base;
  const rows = await db
    .select({ id: tableReservations.id })
    .from(tableReservations)
    .where(q)
    .limit(1);
  return rows.length > 0;
}

function spaEnd(start: Date, minutes: number) {
  return new Date(start.getTime() + minutes * 60000)
}

export async function hasSpaOverlap(
  startAt: Date,
  endAt: Date,
  excludeId?: string
) {
  const candidates = await db
    .select()
    .from(spaAppointments)
    .where(
      and(
        ne(spaAppointments.status, "cancelled"),
        lt(spaAppointments.startAt, endAt)
      )
    );
  return candidates.some((r) => {
    if (excludeId && r.id === excludeId) return false;
    const rEnd = spaEnd(r.startAt, r.durationMinutes);
    return r.startAt < endAt && rEnd > startAt;
  })
}
