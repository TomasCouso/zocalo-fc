import { NextResponse } from 'next/server';
import {
  clearAdminSessionCookie,
  getAdminSessionExpiry,
  setAdminSessionCookie,
  verifyAdminPin,
} from '@/lib/auth';
import {
  BadRequestError,
  clearEvents,
  countEvents,
  getClientIp,
  readJson,
  recordEvent,
} from '@/lib/security';

// Fuerza bruta del PIN: máximo 5 errores por IP y 30 en total cada 15 minutos.
const WINDOW_SECONDS = 15 * 60;
const MAX_FAILS_PER_IP = 5;
const MAX_FAILS_GLOBAL = 30;

export async function GET() {
  const expiresAt = await getAdminSessionExpiry();
  return NextResponse.json({ authenticated: expiresAt !== null, expiresAt });
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  try {
    const [ipFails, globalFails] = await Promise.all([
      countEvents('login_fail', ip, WINDOW_SECONDS),
      countEvents('login_fail', '*', WINDOW_SECONDS),
    ]);
    if (ipFails >= MAX_FAILS_PER_IP || globalFails >= MAX_FAILS_GLOBAL) {
      return NextResponse.json(
        {
          error: 'Demasiados intentos fallidos. Probá de nuevo en 15 minutos.',
        },
        { status: 429, headers: { 'Retry-After': String(WINDOW_SECONDS) } },
      );
    }

    const body = await readJson(req);
    const pin =
      typeof body.pin === 'string' ? body.pin.trim().slice(0, 128) : '';

    if (!verifyAdminPin(pin)) {
      await Promise.all([
        recordEvent('login_fail', ip),
        recordEvent('login_fail', '*'),
      ]);
      // Pequeña demora para frenar ataques automatizados
      await new Promise((r) => setTimeout(r, 600));
      return NextResponse.json({ error: 'PIN incorrecto' }, { status: 401 });
    }

    await clearEvents('login_fail', ip);
    const expiresAt = await setAdminSessionCookie();
    return NextResponse.json({ ok: true, expiresAt });
  } catch (err) {
    if (err instanceof BadRequestError) {
      return NextResponse.json(
        { error: 'Solicitud inválida' },
        { status: 400 },
      );
    }
    console.error(err);
    return NextResponse.json(
      { error: 'Error de autenticación' },
      { status: 500 },
    );
  }
}

export async function DELETE() {
  await clearAdminSessionCookie();
  return NextResponse.json({ ok: true });
}
