import { neon } from '@neondatabase/serverless';

export function getSql() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL environment variable is not set');
  }
  return neon(databaseUrl);
}

let galaSchemaReady: Promise<void> | null = null;

/**
 * Migración liviana e idempotente para bases ya creadas:
 * agrega la columna `kicked` a session_participants si todavía no existe.
 * Se ejecuta una sola vez por instancia del servidor.
 */
export function ensureGalaSchema(): Promise<void> {
  if (!galaSchemaReady) {
    const sql = getSql();
    galaSchemaReady = sql`
      ALTER TABLE session_participants
      ADD COLUMN IF NOT EXISTS kicked BOOLEAN NOT NULL DEFAULT FALSE
    `
      .then(() => undefined)
      .catch((err) => {
        galaSchemaReady = null;
        throw err;
      });
  }
  return galaSchemaReady;
}
