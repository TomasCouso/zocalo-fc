import crypto from 'node:crypto';
import { cookies } from 'next/headers';

const COOKIE_NAME = 'zocalo_admin_session';

function getExpectedToken(): string {
  const pin = process.env.ADMIN_PIN;
  if (!pin) {
    throw new Error('ADMIN_PIN environment variable is not set');
  }
  return crypto
    .createHmac('sha256', pin)
    .update('zocalo-admin-session-v1')
    .digest('hex');
}

export function verifyAdminPin(pin: string): boolean {
  const expected = process.env.ADMIN_PIN;
  if (!expected) return false;
  return pin === expected;
}

export async function setAdminSessionCookie() {
  const token = getExpectedToken();
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7, // 7 días
  });
}

export async function clearAdminSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return false;
    return token === getExpectedToken();
  } catch {
    return false;
  }
}
