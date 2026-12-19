import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { addReview } from '@/db/store';

const reviewSchema = z.object({
  sessionId: z.string().min(1),
  guestId: z.string().nullable(),
  rating: z.number().int().min(1).max(5),
  tags: z.array(z.string()).default([]),
  comment: z.string().max(1000).default(''),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ restaurant: string }> }
) {
  try {
    const { restaurant: slug } = await context.params;
    const body = await req.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid review' }, { status: 400 });
    }
    const review = addReview({
      restaurantSlug: slug,
      ...parsed.data,
    });
    return NextResponse.json({ ok: true, review }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to submit review' },
      { status: 500 }
    );
  }
}
