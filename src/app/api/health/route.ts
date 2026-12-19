import { NextResponse } from 'next/server';
import { isSandboxMode } from '@/lib/env';

export async function GET() {
  return NextResponse.json({
    ok: true,
    mode: isSandboxMode() ? 'sandbox' : 'supabase',
    timestamp: new Date().toISOString(),
  });
}
