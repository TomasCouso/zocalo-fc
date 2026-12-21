import { NextResponse } from 'next/server';
import { ensureGalaSchema, getSql } from '@/lib/db';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const sessionId = Number(body?.session_id);
    const voterToken =
      typeof body?.voter_token === 'string' ? body.voter_token.trim() : '';
    const displayName =
      typeof body?.display_name === 'string' ? body.display_name.trim() : '';

    if (!Number.isInteger(sessionId) || sessionId <= 0) {
      return NextResponse.json({ error: 'Sesión inválida' }, { status: 400 });
    }
    if (!voterToken || !displayName) {
      return NextResponse.json(
        { error: 'Nombre y token son obligatorios' },
        { status: 400 },
      );
    }

    const sql = getSql();
    await ensureGalaSchema();

    // Si el admin lo sacó de la sala, no puede volver a entrar con el mismo dispositivo.
    const rows = await sql`
      INSERT INTO session_participants (session_id, voter_token, display_name)
      VALUES (${sessionId}, ${voterToken.slice(0, 100)}, ${displayName.slice(0, 60)})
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
    console.error(err);
    return NextResponse.json(
      { error: 'Error al unirse a la gala' },
      { status: 500 },
    );
  }
}
