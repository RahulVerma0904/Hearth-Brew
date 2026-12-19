import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { placeOrder } from '@/db/store';

const orderItemSchema = z.object({
  cart_item_id: z.string(),
  menu_item_id: z.string(),
  name: z.string(),
  variant_name: z.string().optional(),
  spice_level: z.enum(['Mild', 'Medium', 'Hot']).optional(),
  modifier_names: z.array(z.string()).default([]),
  unit_price_paise: z.number().int().nonnegative(),
  quantity: z.number().int().min(1).max(50),
  notes: z.string().max(240).optional(),
  guest_id: z.string(),
  guest_chip: z.string(),
});

const createOrderSchema = z.object({
  tableCode: z.string().min(1),
  sessionId: z.string().min(1),
  guestId: z.string().nullable(),
  items: z.array(orderItemSchema).min(1),
  couponCode: z.string().optional(),
  tipPaise: z.number().int().nonnegative().optional().default(0),
  idempotencyKey: z.string().min(4),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ restaurant: string }> }
) {
  try {
    const { restaurant: slug } = await context.params;
    const body = await req.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid order payload', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const result = placeOrder({
      restaurantSlug: slug,
      tableCode: parsed.data.tableCode,
      sessionId: parsed.data.sessionId,
      guestId: parsed.data.guestId,
      staffId: null,
      items: parsed.data.items,
      couponCode: parsed.data.couponCode,
      tipPaise: parsed.data.tipPaise,
      idempotencyKey: parsed.data.idempotencyKey,
    });

    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 409 });
    }

    return NextResponse.json({ ok: true, order: result.order, tickets: result.tickets }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to place order' },
      { status: 500 }
    );
  }
}
