import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { getSql } from '@/lib/db';

export async function POST(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const action = body?.action;
    const sql = getSql();

    if (action === 'create') {
      const title =
        typeof body?.title === 'string' && body.title.trim()
          ? body.title.trim()
          : 'Gala de Premios Zócalo FC';
      const code =
        typeof body?.code === 'string' && body.code.trim()
          ? body.code.trim().toUpperCase()
          : `GALA-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

      const [session] = await sql`
        INSERT INTO voting_sessions (code, title, status, current_category)
        VALUES (${code}, ${title}, 'LOBBY', 'MVP')
        RETURNING *
      `;
      return NextResponse.json({ session }, { status: 201 });
    }

    if (action === 'update') {
      const sessionId = Number(body?.session_id);
      if (!Number.isInteger(sessionId) || sessionId <= 0) {
        return NextResponse.json({ error: 'Sesión inválida' }, { status: 400 });
      }
      const status = typeof body?.status === 'string' ? body.status : undefined;
      const category =
        typeof body?.current_category === 'string'
          ? body.current_category
          : undefined;

      const [session] = await sql`
        UPDATE voting_sessions
        SET
          status = COALESCE(${status ?? null}, status),
          current_category = COALESCE(${category ?? null}, current_category),
          updated_at = NOW()
        WHERE id = ${sessionId}
        RETURNING *
      `;
      return NextResponse.json({ session });
    }

    if (action === 'reset_category') {
      const sessionId = Number(body?.session_id);
      const category = typeof body?.category === 'string' ? body.category : '';
      if (!Number.isInteger(sessionId) || sessionId <= 0 || !category) {
        return NextResponse.json({ error: 'Datos inválidos' }, { status: 400 });
      }
      await sql`
        DELETE FROM votes
        WHERE session_id = ${sessionId} AND category = ${category}
      `;
      return NextResponse.json({ ok: true });
    }

    if (action === 'reset_gala') {
      const sessionId = Number(body?.session_id);
      if (!Number.isInteger(sessionId) || sessionId <= 0) {
        return NextResponse.json({ error: 'Sesión inválida' }, { status: 400 });
      }
      await sql`DELETE FROM votes WHERE session_id = ${sessionId}`;
      await sql`DELETE FROM session_participants WHERE session_id = ${sessionId}`;
      const [session] = await sql`
        UPDATE voting_sessions
        SET status = 'LOBBY', current_category = 'MVP', updated_at = NOW()
        WHERE id = ${sessionId}
        RETURNING *
      `;
      return NextResponse.json({ session });
    }

    if (action === 'delete_session') {
      const sessionId = Number(body?.session_id);
      if (!Number.isInteger(sessionId) || sessionId <= 0) {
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
      { status: 500 }
    );
  }
}
