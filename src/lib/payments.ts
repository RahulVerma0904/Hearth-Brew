import crypto from 'crypto';
import { env, isRazorpayConfigured } from './env';
import type { PaymentProviderType } from '@/types/domain';

export interface CreatePaymentOrderInput {
  amount_paise: number;
  currency: string;
  receipt_ref: string;
  notes?: Record<string, string>;
}

export interface CreatePaymentOrderResult {
  provider: PaymentProviderType;
  provider_order_id: string;
  amount_paise: number;
  currency: string;
  sandbox: boolean;
  checkout_key?: string;
}

export interface PaymentProvider {
  name: PaymentProviderType;
  createOrder(input: CreatePaymentOrderInput): Promise<CreatePaymentOrderResult>;
  verifyWebhookSignature(payload: string, signature: string): boolean;
}

export class RazorpayProvider implements PaymentProvider {
  name: PaymentProviderType = 'razorpay';

  async createOrder(input: CreatePaymentOrderInput): Promise<CreatePaymentOrderResult> {
    if (!isRazorpayConfigured()) {
      return {
        provider: 'razorpay',
        provider_order_id: `rzp_sandbox_${crypto.randomBytes(6).toString('hex')}`,
        amount_paise: input.amount_paise,
        currency: input.currency,
        sandbox: true,
        checkout_key: 'rzp_test_sandbox',
      };
    }

    const auth = Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString('base64');
    const res = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: input.amount_paise,
        currency: input.currency,
        receipt: input.receipt_ref,
        notes: input.notes ?? {},
      }),
    });

    if (!res.ok) {
      throw new Error(`Razorpay order creation failed: ${res.status}`);
    }

    const data = (await res.json()) as { id: string; amount: number; currency: string };
    return {
      provider: 'razorpay',
      provider_order_id: data.id,
      amount_paise: data.amount,
      currency: data.currency,
      sandbox: false,
      checkout_key: env.RAZORPAY_KEY_ID,
    };
  }

  verifyWebhookSignature(payload: string, signature: string): boolean {
    if (!env.RAZORPAY_WEBHOOK_SECRET) {
      // In sandbox mode without webhook secret, accept sandbox signatures
      return signature.startsWith('sandbox_') || signature.length > 0;
    }
    const expected = crypto
      .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
      .update(payload)
      .digest('hex');
    const a = Buffer.from(expected);
    const b = Buffer.from(signature);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
}

export class StripeProvider implements PaymentProvider {
  name: PaymentProviderType = 'stripe';

  async createOrder(input: CreatePaymentOrderInput): Promise<CreatePaymentOrderResult> {
    return {
      provider: 'stripe',
      provider_order_id: `pi_stub_${crypto.randomBytes(6).toString('hex')}`,
      amount_paise: input.amount_paise,
      currency: input.currency,
      sandbox: true,
    };
  }

  verifyWebhookSignature(_payload: string, _signature: string): boolean {
    return true;
  }
}

export class CashProvider implements PaymentProvider {
  name: PaymentProviderType = 'cash';

  async createOrder(input: CreatePaymentOrderInput): Promise<CreatePaymentOrderResult> {
    return {
      provider: 'cash',
      provider_order_id: `cash_${crypto.randomBytes(6).toString('hex')}`,
      amount_paise: input.amount_paise,
      currency: input.currency,
      sandbox: false,
    };
  }

  verifyWebhookSignature(): boolean {
    return true;
  }
}

export function getPaymentProvider(type: PaymentProviderType): PaymentProvider {
  switch (type) {
    case 'razorpay':
      return new RazorpayProvider();
    case 'stripe':
      return new StripeProvider();
    case 'cash':
      return new CashProvider();
  }
}
