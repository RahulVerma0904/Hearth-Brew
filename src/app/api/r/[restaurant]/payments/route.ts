import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { z } from 'zod';
import {
  findRestaurantBySlug,
  getDb,
  getSessionFinancials,
  recordPaymentSuccess,
} from '@/db/store';
import { getPaymentProvider } from '@/lib/payments';
import { sendReceiptEmail } from '@/lib/email';

const paymentSchema = z.object({
  sessionId: z.string().min(1),
  provider: z.enum(['razorpay', 'stripe', 'cash']),
  amountPaise: z.number().int().positive(),
  tipPaise: z.number().int().nonnegative().default(0),
  splitMode: z.enum(['all', 'by_guest', 'equal', 'partial']).default('all'),
  guestIds: z.array(z.string()).default([]),
  recipientEmail: z.string().email().nullable().optional(),
  idempotencyKey: z.string().min(4),
  confirmSandboxCapture: z.boolean().optional().default(true),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ restaurant: string }> }
) {
  try {
    const { restaurant: slug } = await context.params;
    const body = await req.json();
    const parsed = paymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid payment payload', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const found = findRestaurantBySlug(slug);
    if (!found) return NextResponse.json({ error: 'Restaurant not found' }, { status: 404 });

    const db = getDb();
    const session = db.sessions.find((s) => s.id === parsed.data.sessionId);
    if (!session) return NextResponse.json({ error: 'Session not found' }, { status: 404 });

    const table = db.tables.find((t) => t.id === session.table_id);
    const financials = getSessionFinancials(session.id);

    const provider = getPaymentProvider(parsed.data.provider);
    const orderResult = await provider.createOrder({
      amount_paise: parsed.data.amountPaise + parsed.data.tipPaise,
      currency: found.restaurant.currency,
      receipt_ref: `sess_${session.id}`,
    });

    // If cash or sandbox capture enabled, finalize immediately
    if (parsed.data.provider === 'cash' || parsed.data.confirmSandboxCapture) {
      const providerPaymentId = `${parsed.data.provider}_pay_${crypto.randomBytes(5).toString('hex')}`;
      const recorded = recordPaymentSuccess({
        restaurantSlug: slug,
        sessionId: session.id,
        provider: parsed.data.provider,
        providerOrderId: orderResult.provider_order_id,
        providerPaymentId,
        amountPaise: Math.min(parsed.data.amountPaise, financials.balance_due_paise || parsed.data.amountPaise),
        tipPaise: parsed.data.tipPaise,
        splitMode: parsed.data.splitMode,
        guestIds: parsed.data.guestIds,
        recipientEmail: parsed.data.recipientEmail ?? null,
        idempotencyKey: parsed.data.idempotencyKey,
      });

      const sessionOrders = db.orders.filter(
        (o) => o.session_id === session.id && o.status !== 'cancelled'
      );
      const emailResult = await sendReceiptEmail({
        restaurant: found.restaurant,
        settings: found.settings,
        tableCode: table?.code || 'T1',
        receiptNumber: recorded.receipt.receipt_number,
        recipientEmail: parsed.data.recipientEmail ?? null,
        orders: sessionOrders,
        paidPaise: recorded.payment.amount_paise,
        tipPaise: recorded.payment.tip_paise,
        provider: parsed.data.provider,
      });

      return NextResponse.json(
        {
          ok: true,
          payment: recorded.payment,
          receipt: recorded.receipt,
          receiptHtml: emailResult.html,
          emailSent: emailResult.sent,
          emailSandbox: emailResult.sandbox,
          sessionClosed: recorded.sessionClosed,
          financials: getSessionFinancials(session.id),
        },
        { status: 201 }
      );
    }

    return NextResponse.json({ ok: true, order: orderResult }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Payment failed' },
      { status: 500 }
    );
  }
}
