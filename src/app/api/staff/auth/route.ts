import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { findRestaurantBySlug, getDb } from '@/db/store';

const authSchema = z.object({
  restaurantSlug: z.string().default('hearth-and-brew'),
  pin: z.string().length(4).optional(),
  email: z.string().email().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = authSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid credentials format' }, { status: 400 });
    }
    const found = findRestaurantBySlug(parsed.data.restaurantSlug);
    if (!found) return NextResponse.json({ error: 'Restaurant not found' }, { status: 404 });

    const db = getDb();
    const staffMember = db.staff.find(
      (s) =>
        s.restaurant_id === found.restaurant.id &&
        ((parsed.data.pin && s.pin === parsed.data.pin) ||
          (parsed.data.email && s.email.toLowerCase() === parsed.data.email.toLowerCase()))
    );

    if (!staffMember) {
      return NextResponse.json({ error: 'Invalid PIN or email' }, { status: 401 });
    }

    if (!staffMember.is_active) {
      return NextResponse.json(
        { error: 'Access not allowed. Ask the Owner to enable your account in the Owner Console.' },
        { status: 403 }
      );
    }

    const res = NextResponse.json({
      ok: true,
      staff: {
        id: staffMember.id,
        name: staffMember.name,
        role: staffMember.role,
        restaurant_id: staffMember.restaurant_id,
      },
    });
    res.cookies.set('staff_session', JSON.stringify({ id: staffMember.id, role: staffMember.role, name: staffMember.name }), {
      httpOnly: false,
      path: '/',
      maxAge: 60 * 60 * 12,
    });
    return res;
  } catch {
    return NextResponse.json({ error: 'Auth failed' }, { status: 500 });
  }
}
