import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { ensureGalaSchema, getSql } from '@/lib/db';
import { FIRST_CATEGORY, isGalaCategory, isGalaStatus } from '@/lib/gala';

function parseSessionId(value: unknown): number | null {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function POST(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const action = body?.action;
    const sql = getSql();
    await ensureGalaSchema();

    if (action === 'create') {
      const title =
        typeof body?.title === 'string' && body.title.trim()
          ? body.title.trim().slice(0, 100)
          : 'Gala de Premios Zócalo FC';
      const code =
        typeof body?.code === 'string' && body.code.trim()
          ? body.code.trim().toUpperCase().slice(0, 20)
          : `GALA-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

      const [session] = await sql`
        INSERT INTO voting_sessions (code, title, status, current_category)
        VALUES (${code}, ${title}, 'LOBBY', ${FIRST_CATEGORY})
        RETURNING *
      `;
      return NextResponse.json({ session }, { status: 201 });
    }

    if (action === 'update') {
      const sessionId = parseSessionId(body?.session_id);
      if (!sessionId) {
        return NextResponse.json({ error: 'Sesión inválida' }, { status: 400 });
      }
      const status = body?.status ?? null;
      const category = body?.current_category ?? null;
      if (status !== null && !isGalaStatus(status)) {
        return NextResponse.json({ error: 'Estado inválido' }, { status: 400 });
      }
      if (category !== null && !isGalaCategory(category)) {
        return NextResponse.json(
          { error: 'Categoría inválida' },
          { status: 400 },
        );
      }

      const [session] = await sql`
        UPDATE voting_sessions
        SET
          status = COALESCE(${status}, status),
          current_category = COALESCE(${category}, current_category),
          updated_at = NOW()
        WHERE id = ${sessionId}
        RETURNING *
      `;
      return NextResponse.json({ session });
    }

    if (action === 'kick_participant') {
      const sessionId = parseSessionId(body?.session_id);
      const participantId = parseSessionId(body?.participant_id);
      if (!sessionId || !participantId) {
        return NextResponse.json({ error: 'Datos inválidos' }, { status: 400 });
      }
      const rows = await sql`
        UPDATE session_participants
        SET kicked = TRUE
        WHERE id = ${participantId} AND session_id = ${sessionId}
        RETURNING voter_token
      `;
      if (rows.length === 0) {
        return NextResponse.json(
          { error: 'Participante no encontrado' },
          { status: 404 },
        );
      }
      // Sus votos dejan de contar
      await sql`
        DELETE FROM votes
        WHERE session_id = ${sessionId} AND voter_token = ${rows[0].voter_token}
      `;
      return NextResponse.json({ ok: true });
    }

    if (action === 'reset_category') {
      const sessionId = parseSessionId(body?.session_id);
      const category = body?.category;
      if (!sessionId || !isGalaCategory(category)) {
        return NextResponse.json({ error: 'Datos inválidos' }, { status: 400 });
      }
      await sql`
        DELETE FROM votes
        WHERE session_id = ${sessionId} AND category = ${category}
      `;
      return NextResponse.json({ ok: true });
    }

    if (action === 'reset_gala') {
      const sessionId = parseSessionId(body?.session_id);
      if (!sessionId) {
        return NextResponse.json({ error: 'Sesión inválida' }, { status: 400 });
      }
      await sql`DELETE FROM votes WHERE session_id = ${sessionId}`;
      await sql`DELETE FROM session_participants WHERE session_id = ${sessionId}`;
      const [session] = await sql`
        UPDATE voting_sessions
        SET status = 'LOBBY', current_category = ${FIRST_CATEGORY}, updated_at = NOW()
        WHERE id = ${sessionId}
        RETURNING *
      `;
      return NextResponse.json({ session });
    }

    if (action === 'delete_session') {
      const sessionId = parseSessionId(body?.session_id);
      if (!sessionId) {
        return NextResponse.json({ error: 'Sesión inválida' }, { status: 400 });
      }
      await sql`DELETE FROM voting_sessions WHERE id = ${sessionId}`;
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: 'Acción inválida' }, { status: 400 });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: 'Error gestionando la gala' },
      { status: 500 },
    );
  }
}
