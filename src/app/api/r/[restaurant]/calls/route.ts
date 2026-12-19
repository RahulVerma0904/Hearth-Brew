import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createWaiterCall } from '@/db/store';

const callSchema = z.object({
  tableCode: z.string().min(1),
  sessionId: z.string().min(1),
  guestId: z.string().nullable(),
  reason: z.enum(['water', 'cutlery', 'bill', 'help', 'other']),
  note: z.string().max(240).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ restaurant: string }> }
) {
  try {
    const { restaurant: slug } = await context.params;
    const body = await req.json();
    const parsed = callSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid waiter call' }, { status: 400 });
    }
    const call = createWaiterCall({
      restaurantSlug: slug,
      ...parsed.data,
    });
    return NextResponse.json({ ok: true, call }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create waiter call' },
      { status: 500 }
    );
  }
}
