import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { z } from 'zod';
import { getDb, persistDb } from '@/db/store';

const leadSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  restaurant_name: z.string().min(2),
  phone: z.string().optional().default(''),
  tables_count: z.coerce.number().int().min(1).max(500).default(10),
  message: z.string().optional().default(''),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = leadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid lead submission', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const db = getDb();
    const lead = {
      id: `lead_${crypto.randomBytes(5).toString('hex')}`,
      ...parsed.data,
      created_at: new Date().toISOString(),
    };
    db.demoLeads.unshift(lead);
    persistDb(db);

    return NextResponse.json({ ok: true, lead }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to submit lead' }, { status: 500 });
  }
}
