import { Resend } from 'resend';
import { env, isResendConfigured } from './env';
import { formatCurrency } from './pricing';
import type { Order, Restaurant, RestaurantSettings } from '@/types/domain';

export interface ReceiptEmailPayload {
  restaurant: Restaurant;
  settings: RestaurantSettings;
  tableCode: string;
  receiptNumber: string;
  recipientEmail: string | null;
  orders: Order[];
  paidPaise: number;
  tipPaise: number;
  provider: string;
}

export function renderReceiptHtml(payload: ReceiptEmailPayload): string {
  const { restaurant, settings, tableCode, receiptNumber, orders, paidPaise, tipPaise, provider } = payload;
  const sym = restaurant.currency_symbol;
  const rows = orders
    .flatMap((o) => o.items)
    .filter((i) => i.status !== 'rejected')
    .map(
      (item) => `
      <tr>
        <td style="padding:8px 0;border-bottom:1px solid #ece7df;">
          <strong>${item.quantity} × ${item.name}</strong>
          ${item.variant_name ? `<span style="color:#6b6560;font-size:12px;"> (${item.variant_name})</span>` : ''}
        </td>
        <td style="padding:8px 0;border-bottom:1px solid #ece7df;text-align:right;font-family:monospace;">
          ${formatCurrency(item.total_paise, sym)}
        </td>
      </tr>`
    )
    .join('');

  return `
  <div style="font-family:system-ui,-apple-system,sans-serif;background:#F6F1E7;padding:24px;color:#181615;">
    <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:16px;padding:24px;border:1px solid #e6dfd3;">
      <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #181615;padding-bottom:12px;margin-bottom:16px;">
        <div>
          <h1 style="margin:0;font-size:22px;">${restaurant.name}</h1>
          <p style="margin:4px 0 0;font-size:12px;color:#6b6560;">${settings.address || 'Dine-In Receipt'}</p>
          ${settings.gst_number ? `<p style="margin:2px 0 0;font-size:11px;color:#6b6560;">GSTIN: ${settings.gst_number}</p>` : ''}
        </div>
        <div style="background:#FF5A2B;color:#fff;padding:6px 12px;border-radius:999px;font-weight:700;font-size:12px;">PAID</div>
      </div>
      <p style="font-family:monospace;font-size:12px;color:#6b6560;margin:0 0 16px;">
        TABLE ${tableCode} · RECEIPT ${receiptNumber} · ${provider.toUpperCase()}
      </p>
      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        ${rows}
      </table>
      <div style="margin-top:16px;padding-top:12px;border-top:1px solid #ece7df;font-size:13px;">
        ${tipPaise > 0 ? `<div style="display:flex;justify-content:space-between;margin-bottom:4px;"><span>Tip</span><span>${formatCurrency(tipPaise, sym)}</span></div>` : ''}
        <div style="display:flex;justify-content:space-between;font-size:18px;font-weight:700;margin-top:8px;">
          <span>Total Paid</span>
          <span>${formatCurrency(paidPaise, sym)}</span>
        </div>
      </div>
      <p style="margin:20px 0 0;font-size:12px;color:#6b6560;text-align:center;">
        Thank you for dining with ${restaurant.name}!
      </p>
    </div>
  </div>`;
}

export async function sendReceiptEmail(
  payload: ReceiptEmailPayload
): Promise<{ sent: boolean; sandbox: boolean; messageId?: string; html: string }> {
  const html = renderReceiptHtml(payload);
  if (!payload.recipientEmail) {
    return { sent: false, sandbox: true, html };
  }

  if (!isResendConfigured()) {
    return {
      sent: true,
      sandbox: true,
      messageId: `sandbox_email_${Date.now()}`,
      html,
    };
  }

  const resend = new Resend(env.RESEND_API_KEY);
  const res = await resend.emails.send({
    from: env.RESEND_FROM_EMAIL,
    to: payload.recipientEmail,
    subject: `Your receipt from ${payload.restaurant.name} (${payload.receiptNumber})`,
    html,
  });

  return {
    sent: !res.error,
    sandbox: false,
    messageId: res.data?.id,
    html,
  };
}
