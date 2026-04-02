import { db } from '@/db';
import { staffShifts } from '@/db/schema';
import { requireAuth } from '@/lib/api/guards';
import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
	const { session, response } = await requireAuth();
	if (response) return response;
	void session;
	const { id } = await ctx.params;
	const rows = await db
		.select()
		.from(staffShifts)
		.where(eq(staffShifts.staffId, id));
	return NextResponse.json({ shifts: rows });
}
