import { NextResponse } from 'next/server';
import {
  clearAdminSessionCookie,
  getAdminSessionExpiry,
  setAdminSessionCookie,
  verifyAdminPin,
} from '@/lib/auth';

export async function GET() {
  const expiresAt = await getAdminSessionExpiry();
  return NextResponse.json({ authenticated: expiresAt !== null, expiresAt });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const pin = typeof body?.pin === 'string' ? body.pin.trim() : '';

    if (!verifyAdminPin(pin)) {
      return NextResponse.json({ error: 'PIN incorrecto' }, { status: 401 });
    }

    const expiresAt = await setAdminSessionCookie();
    return NextResponse.json({ ok: true, expiresAt });
  } catch {
    return NextResponse.json({ error: 'Solicitud inválida' }, { status: 400 });
  }
}

export async function DELETE() {
  await clearAdminSessionCookie();
  return NextResponse.json({ ok: true });
}
