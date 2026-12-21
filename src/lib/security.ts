import { getSql } from './db';

const MAX_JSON_BYTES = 64 * 1024;

export class BadRequestError extends Error {}

/** Lee el cuerpo como JSON con un tope de tamaño real (aunque no venga Content-Length). */
export async function readJson(req: Request): Promise<Record<string, unknown>> {
  const text = await req.text();
  if (Buffer.byteLength(text) > MAX_JSON_BYTES) {
    throw new BadRequestError('Pedido demasiado grande');
  }
  try {
    const parsed = JSON.parse(text);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // cae abajo
  }
  throw new BadRequestError('JSON inválido');
}

/** IP del cliente según el proxy de la plataforma (Vercel pone la real primero). */
export function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  const ip =
    forwarded?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip')?.trim() ||
    'unknown';
  return ip.slice(0, 64);
}

/** Texto limpio: sin caracteres de control ni invisibles, recortado y con largo máximo. */
export function cleanText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value
    .normalize('NFC')
    .replace(
      /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g,
      '',
    )
    .trim()
    .slice(0, maxLength);
}

export function toInt(
  value: unknown,
  { min, max }: { min: number; max: number },
): number | null {
  const n =
    typeof value === 'string' && value.trim() === '' ? NaN : Number(value);
  if (!Number.isInteger(n) || n < min || n > max) return null;
  return n;
}

let rateSchemaReady: Promise<void> | null = null;
function ensureRateSchema() {
  if (!rateSchemaReady) {
    const sql = getSql();
    rateSchemaReady = sql`
      CREATE TABLE IF NOT EXISTS rate_limit_events (
        id BIGSERIAL PRIMARY KEY,
        bucket VARCHAR(40) NOT NULL,
        key VARCHAR(100) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      )
    `
      .then(
        () =>
          sql`CREATE INDEX IF NOT EXISTS rate_limit_events_lookup
              ON rate_limit_events (bucket, key, created_at)`,
      )
      .then(() => undefined)
      .catch((err) => {
        rateSchemaReady = null;
        throw err;
      });
  }
  return rateSchemaReady;
}

/** Cuántos eventos registró esta clave en la ventana de tiempo. */
export async function countEvents(
  bucket: string,
  key: string,
  windowSeconds: number,
): Promise<number> {
  await ensureRateSchema();
  const sql = getSql();
  const rows = await sql`
    SELECT COUNT(*)::int AS count FROM rate_limit_events
    WHERE bucket = ${bucket} AND key = ${key}
      AND created_at > NOW() - make_interval(secs => ${windowSeconds})
  `;
  return rows[0]?.count ?? 0;
}

export async function recordEvent(bucket: string, key: string) {
  await ensureRateSchema();
  const sql = getSql();
  await sql`INSERT INTO rate_limit_events (bucket, key) VALUES (${bucket}, ${key.slice(0, 100)})`;
  // Limpieza ocasional de eventos viejos
  if (Math.random() < 0.05) {
    await sql`DELETE FROM rate_limit_events WHERE created_at < NOW() - INTERVAL '1 day'`;
  }
}

export async function clearEvents(bucket: string, key: string) {
  await ensureRateSchema();
  const sql = getSql();
  await sql`DELETE FROM rate_limit_events WHERE bucket = ${bucket} AND key = ${key}`;
}
