import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { ensureGalaSchema, getSql } from '@/lib/db';
import { FIRST_CATEGORY, isGalaCategory, isGalaStatus } from '@/lib/gala';
import { BadRequestError, cleanText, readJson } from '@/lib/security';

function parseSessionId(value: unknown): number | null {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function POST(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  try {
    const body = await readJson(req);
    const action = body?.action;
    const sql = getSql();
    await ensureGalaSchema();

    if (action === 'create') {
      const title = cleanText(body.title, 100) || 'Gala de Premios Zócalo FC';
      const customCode = cleanText(body.code, 20)
        .toUpperCase()
        .replace(/[^A-Z0-9-]/g, '');
      const code =
        customCode ||
        `GALA-${crypto.randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase()}`;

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
    if (err instanceof BadRequestError) {
      return NextResponse.json(
        { error: 'Solicitud inválida' },
        { status: 400 },
      );
    }
    if ((err as { code?: string })?.code === '23505') {
      return NextResponse.json(
        { error: 'Ya existe una gala con ese código' },
        { status: 409 },
      );
    }
    console.error(err);
    return NextResponse.json(
      { error: 'Error gestionando la gala' },
      { status: 500 },
    );
  }
}
