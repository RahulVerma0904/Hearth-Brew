import { NextRequest, NextResponse } from 'next/server';
import { getPaymentProvider } from '@/lib/payments';
import { recordPaymentSuccess } from '@/db/store';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ restaurant: string }> }
) {
  const { restaurant: slug } = await context.params;
  const rawBody = await req.text();
  const signature = req.headers.get('x-razorpay-signature') || '';
  const provider = getPaymentProvider('razorpay');

  if (!provider.verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 });
  }

  try {
    const payload = JSON.parse(rawBody) as {
      event?: string;
      sessionId?: string;
      providerOrderId?: string;
      providerPaymentId?: string;
      amountPaise?: number;
      tipPaise?: number;
      idempotencyKey?: string;
    };

    if (payload.sessionId && payload.amountPaise) {
      const recorded = recordPaymentSuccess({
        restaurantSlug: slug,
        sessionId: payload.sessionId,
        provider: 'razorpay',
        providerOrderId: payload.providerOrderId || `rzp_wh_${Date.now()}`,
        providerPaymentId: payload.providerPaymentId || `pay_wh_${Date.now()}`,
        amountPaise: payload.amountPaise,
        tipPaise: payload.tipPaise ?? 0,
        splitMode: 'all',
        guestIds: [],
        idempotencyKey: payload.idempotencyKey || `wh_${payload.providerPaymentId || Date.now()}`,
      });
      return NextResponse.json({ ok: true, payment: recorded.payment });
    }

    return NextResponse.json({ ok: true, ignored: true });
  } catch {
    return NextResponse.json({ error: 'Invalid webhook payload' }, { status: 400 });
  }
}
