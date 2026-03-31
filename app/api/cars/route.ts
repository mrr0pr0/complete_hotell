import { db } from "@/db"; 
import { requireAuth } from "@/lib/api/guards";
import z from "zod";
import { cars } from "@/db/schema";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

const postSchema = z.object({
    make: z.string().min(1),
    model: z.string().min(1),
    year: z.number().int(),
    dailyRate: z.union([z.string(), z.number()]),
    status: z.enum(["available", "rented", "maintenance"]).optional(),
    color: z.string().optional(),
    licensePlate: z.string().optional(),
});

export async function GET(req: Request) {
    const { session, response } = await requireAuth();
    if (response) return response;
    void session;
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const allowed = ["available", "rented", "maintenance"] as const;
    const list =
        status && (allowed as readonly string[]).includes(status)
            ? await db
                    .select()
                    .from(cars)
                    .where(eq(cars.status, status as (typeof allowed)[number]))
            : await db.select().from(cars)
    return NextResponse.json({ cars: list})
}

export async function POST(req: Request) {
    const { session, response } = await requireAuth();
    if (response) return response;
    void session;
    const json = await req.json().catch(() => null);
    const parsed = postSchema.safeParse(json);
    if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.flatten() }, {status: 400});
    }
    const b = parsed.data;
    const [row] = await db
        .insert(cars)
        .values({
            make: b.make,
            model: b.model,
            year: b.year,
            dailyRate: String(b.dailyRate),
            status: b.status ?? "available",
            color: b.color ?? null,
            licensePlate: b.licensePlate ?? null,
        })
        .returning();
    return NextResponse.json({ car: row }, {status: 201 });
}