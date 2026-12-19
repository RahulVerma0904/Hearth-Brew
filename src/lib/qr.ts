import crypto from 'crypto';
import { env } from './env';

export interface QrPayload {
  r: string; // restaurant slug
  t: string; // table code
  v: number; // qr_token_version
}

export function signQrToken(payload: QrPayload): string {
  const data = `${payload.r}:${payload.t}:${payload.v}`;
  const sig = crypto
    .createHmac('sha256', env.QR_SIGNING_SECRET)
    .update(data)
    .digest('hex')
    .slice(0, 16);
  return `${payload.v}.${sig}`;
}

export function verifyQrToken(
  restaurantSlug: string,
  tableCode: string,
  token: string | null | undefined,
  expectedVersion: number
): { valid: boolean; reason?: string } {
  if (!token) {
    return { valid: false, reason: 'missing_token' };
  }
  const parts = token.split('.');
  if (parts.length !== 2) {
    return { valid: false, reason: 'malformed_token' };
  }
  const version = Number(parts[0]);
  if (!Number.isInteger(version) || version !== expectedVersion) {
    return { valid: false, reason: 'expired_token' };
  }
  const expected = signQrToken({ r: restaurantSlug, t: tableCode, v: expectedVersion });
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false, reason: 'invalid_signature' };
  }
  return { valid: true };
}

export function buildTableQrUrl(
  baseUrl: string,
  restaurantSlug: string,
  tableCode: string,
  tokenVersion: number
): string {
  const token = signQrToken({ r: restaurantSlug, t: tableCode, v: tokenVersion });
  const cleanBase = baseUrl.replace(/\/+$/, '');
  return `${cleanBase}/r/${restaurantSlug}/t/${tableCode}?t=${encodeURIComponent(token)}`;
}
