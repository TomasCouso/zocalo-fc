import { NextResponse } from 'next/server';
import { ensureGalaSchema, getSql } from '@/lib/db';
import { isGalaCategory } from '@/lib/gala';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const sessionId = Number(body?.session_id);
    const category =
      typeof body?.category === 'string' ? body.category.trim() : '';
    const voterToken =
      typeof body?.voter_token === 'string' ? body.voter_token.trim() : '';

    if (
      !Number.isInteger(sessionId) ||
      sessionId <= 0 ||
      !isGalaCategory(category) ||
      !voterToken
    ) {
      return NextResponse.json({ error: 'Datos inválidos' }, { status: 400 });
    }

    const sql = getSql();
    await ensureGalaSchema();

    // Sólo pueden votar los que entraron a la sala y no fueron expulsados
    const participantRows = await sql`
      SELECT kicked FROM session_participants
      WHERE session_id = ${sessionId} AND voter_token = ${voterToken}
      LIMIT 1
    `;
    if (participantRows.length === 0) {
      return NextResponse.json(
        { error: 'Primero tenés que entrar a la sala' },
        { status: 403 },
      );
    }
    if (participantRows[0].kicked) {
      return NextResponse.json(
        { error: 'El admin te sacó de esta sala.' },
        { status: 403 },
      );
    }

    // Verificar que la sesión esté en estado VOTING y en esa categoría
    const sessions = await sql`
      SELECT id, status, current_category
      FROM voting_sessions
      WHERE id = ${sessionId}
    `;
    if (sessions.length === 0) {
      return NextResponse.json(
        { error: 'Sesión no encontrada' },
        { status: 404 },
      );
    }
    const session = sessions[0];
    if (session.status !== 'VOTING' || session.current_category !== category) {
      return NextResponse.json(
        { error: 'La votación para esta categoría no está abierta' },
        { status: 409 },
      );
    }

    if (category === 'PENALES') {
      const rankings: Array<{ player_id: number; points: number }> =
        Array.isArray(body?.rankings) ? body.rankings : [];

      if (rankings.length !== 5) {
        return NextResponse.json(
          { error: 'Debés elegir exactamente 5 jugadores para PENALES' },
          { status: 400 },
        );
      }

      const playerIds = rankings.map((r) => Number(r.player_id));
      const points = rankings.map((r) => Number(r.points));

      const uniquePlayers = new Set(playerIds);
      const validPoints = [5, 4, 3, 2, 1];
      const hasAllPoints = validPoints.every((pt) => points.includes(pt));

      if (
        uniquePlayers.size !== 5 ||
        playerIds.some((id) => !Number.isInteger(id) || id <= 0) ||
        !hasAllPoints
      ) {
        return NextResponse.json(
          {
            error:
              'Los 5 jugadores deben ser distintos y tener los puntajes 5, 4, 3, 2 y 1',
          },
          { status: 400 },
        );
      }

      // Guardado atómico en transacción
      await sql.transaction(
        rankings.map(
          (r) =>
            sql`
            INSERT INTO votes (session_id, category, voter_token, player_id, points)
            VALUES (${sessionId}, ${category}, ${voterToken}, ${Number(r.player_id)}, ${Number(r.points)})
          `,
        ),
      );

      return NextResponse.json({ ok: true });
    }

    // Voto simple (BIDON, REVELACION, MVP, CAPITAN)
    const playerId = Number(body?.player_id);
    if (!Number.isInteger(playerId) || playerId <= 0) {
      return NextResponse.json({ error: 'Jugador inválido' }, { status: 400 });
    }

    await sql`
      INSERT INTO votes (session_id, category, voter_token, player_id, points)
      VALUES (${sessionId}, ${category}, ${voterToken}, ${playerId}, 1)
    `;

    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const pgCode = (err as { code?: string })?.code;
    if (pgCode === '23505') {
      return NextResponse.json(
        { error: 'Ya emitiste tu voto en esta categoría' },
        { status: 409 },
      );
    }
    console.error(err);
    return NextResponse.json(
      { error: 'Error registrando el voto' },
      { status: 500 },
    );
  }
}
