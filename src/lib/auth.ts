import crypto from 'node:crypto';
import { cookies } from 'next/headers';

const COOKIE_NAME = 'zocalo_admin_session';

/** Duración de la sesión de admin: 1 hora desde el login. */
export const ADMIN_SESSION_SECONDS = 60 * 60;

function sign(issuedAt: number): string {
  // ADMIN_SESSION_SECRET (larga y aleatoria) es lo recomendado; si falta se usa el PIN.
  const secret = process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PIN;
  if (!secret) {
    throw new Error('ADMIN_PIN environment variable is not set');
  }
  return crypto
    .createHmac('sha256', secret)
    .update(`zocalo-admin-session-v2:${issuedAt}`)
    .digest('hex');
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

export function verifyAdminPin(pin: string): boolean {
  const expected = process.env.ADMIN_PIN;
  if (!expected || !pin) return false;
  // Se comparan hashes de igual largo para no filtrar información por tiempos
  const hash = (v: string) =>
    crypto.createHash('sha256').update(v).digest('hex');
  return safeEqual(hash(pin), hash(expected));
}

/** Crea la cookie de sesión y devuelve el instante (ms) en que expira. */
export async function setAdminSessionCookie(): Promise<number> {
  const issuedAt = Date.now();
  const token = `${issuedAt}.${sign(issuedAt)}`;
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'strict',
    priority: 'high',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: ADMIN_SESSION_SECONDS,
  });
  return issuedAt + ADMIN_SESSION_SECONDS * 1000;
}

export async function clearAdminSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

/**
 * Devuelve el instante (ms) en que vence la sesión actual,
 * o null si no hay sesión válida (inexistente, adulterada o vencida).
 */
export async function getAdminSessionExpiry(): Promise<number | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return null;

    const [issuedRaw, signature] = token.split('.');
    const issuedAt = Number(issuedRaw);
    if (!Number.isFinite(issuedAt) || !signature) return null;
    if (!safeEqual(signature, sign(issuedAt))) return null;

    const expiresAt = issuedAt + ADMIN_SESSION_SECONDS * 1000;
    const now = Date.now();
    if (issuedAt > now + 60_000 || now >= expiresAt) return null;
    return expiresAt;
  } catch {
    return null;
  }
}

export async function isAdminAuthenticated(): Promise<boolean> {
  return (await getAdminSessionExpiry()) !== null;
}
