import { NextResponse } from 'next/server';
import { ensureGalaSchema, getSql } from '@/lib/db';
import {
  BadRequestError,
  cleanText,
  countEvents,
  getClientIp,
  readJson,
  recordEvent,
  toInt,
} from '@/lib/security';
import { isVoterToken } from '@/lib/gala';

// Anti-spam: máximo 60 ingresos por IP (todos comparten el wifi) cada 10 minutos y 150 personas por sala.
const JOIN_WINDOW_SECONDS = 10 * 60;
const MAX_JOINS_PER_IP = 60;
const MAX_PARTICIPANTS = 150;

export async function POST(req: Request) {
  try {
    const body = await readJson(req);
    const sessionId = toInt(body.session_id, { min: 1, max: 2147483647 });
    const voterToken =
      typeof body.voter_token === 'string' ? body.voter_token.trim() : '';
    const displayName = cleanText(body.display_name, 30);

    if (sessionId === null) {
      return NextResponse.json({ error: 'Sesión inválida' }, { status: 400 });
    }
    if (!isVoterToken(voterToken) || !displayName) {
      return NextResponse.json(
        { error: 'Nombre y token son obligatorios' },
        { status: 400 },
      );
    }

    const sql = getSql();
    await ensureGalaSchema();

    const ip = getClientIp(req);
    if (
      (await countEvents('gala_join', ip, JOIN_WINDOW_SECONDS)) >=
      MAX_JOINS_PER_IP
    ) {
      return NextResponse.json(
        { error: 'Demasiados intentos. Esperá unos minutos.' },
        { status: 429 },
      );
    }

    const [sessions, countRows] = await Promise.all([
      sql`SELECT status FROM voting_sessions WHERE id = ${sessionId}`,
      sql`
        SELECT COUNT(*)::int AS count FROM session_participants
        WHERE session_id = ${sessionId} AND kicked = FALSE AND voter_token <> ${voterToken}
      `,
    ]);
    if (sessions.length === 0) {
      return NextResponse.json(
        { error: 'Sesión no encontrada' },
        { status: 404 },
      );
    }
    if (sessions[0].status === 'FINISHED') {
      return NextResponse.json(
        { error: 'La gala ya terminó' },
        { status: 409 },
      );
    }
    if ((countRows[0]?.count ?? 0) >= MAX_PARTICIPANTS) {
      return NextResponse.json(
        { error: 'La sala está llena' },
        { status: 409 },
      );
    }

    await recordEvent('gala_join', ip);

    // Si el admin lo sacó de la sala, no puede volver a entrar con el mismo dispositivo.
    const rows = await sql`
      INSERT INTO session_participants (session_id, voter_token, display_name)
      VALUES (${sessionId}, ${voterToken}, ${displayName})
      ON CONFLICT (session_id, voter_token)
      DO UPDATE SET display_name = EXCLUDED.display_name
      WHERE session_participants.kicked = FALSE
      RETURNING id
    `;

    if (rows.length === 0) {
      return NextResponse.json(
        { error: 'El admin te sacó de esta sala.' },
        { status: 403 },
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof BadRequestError) {
      return NextResponse.json(
        { error: 'Solicitud inválida' },
        { status: 400 },
      );
    }
    console.error(err);
    return NextResponse.json(
      { error: 'Error al unirse a la gala' },
      { status: 500 },
    );
  }
}
