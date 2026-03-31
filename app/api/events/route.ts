import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/api/guards';
import { z } from 'zod';

const postSchema = z.object({
	wineEventId: z.string().uuid(),
	guestName: z.string().min(1),
	partySize: z.number().int().positive().optional(),
	status: z.enum(['pending', 'confirmed', 'attended', 'cancelled']).optional(),
});
