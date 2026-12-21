import { NextResponse } from 'next/server';
import { ensureGalaSchema, getSql } from '@/lib/db';
import { isGalaCategory, isVoterToken } from '@/lib/gala';
import { BadRequestError, readJson, toInt } from '@/lib/security';

const MAX_ID = 2147483647;

export async function POST(req: Request) {
  try {
    const body = await readJson(req);
    const sessionId = toInt(body.session_id, { min: 1, max: MAX_ID });
    const category = body.category;
    const voterToken = body.voter_token;

    if (
      sessionId === null ||
      !isGalaCategory(category) ||
      !isVoterToken(voterToken)
    ) {
      return NextResponse.json({ error: 'Datos inválidos' }, { status: 400 });
    }

    const sql = getSql();
    await ensureGalaSchema();

    const [sessions, participantRows] = await Promise.all([
      sql`SELECT status, current_category FROM voting_sessions WHERE id = ${sessionId}`,
      sql`
        SELECT kicked FROM session_participants
        WHERE session_id = ${sessionId} AND voter_token = ${voterToken}
        LIMIT 1
      `,
    ]);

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

    // Sólo pueden votar los que entraron a la sala y no fueron expulsados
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

    // Lista de [jugador, puntos] a guardar
    let ballot: Array<{ playerId: number; points: number }>;

    if (category === 'PENALES') {
      const rankings = Array.isArray(body.rankings) ? body.rankings : [];
      if (rankings.length !== 5) {
        return NextResponse.json(
          { error: 'Debés elegir exactamente 5 jugadores para PENALES' },
          { status: 400 },
        );
      }
      ballot = rankings.map((r) => {
        const row = (r ?? {}) as Record<string, unknown>;
        return {
          playerId: toInt(row.player_id, { min: 1, max: MAX_ID }) ?? 0,
          points: toInt(row.points, { min: 1, max: 5 }) ?? 0,
        };
      });
      const uniquePlayers = new Set(ballot.map((b) => b.playerId));
      const uniquePoints = new Set(ballot.map((b) => b.points));
      if (
        ballot.some((b) => b.playerId === 0 || b.points === 0) ||
        uniquePlayers.size !== 5 ||
        uniquePoints.size !== 5
      ) {
        return NextResponse.json(
          {
            error:
              'Los 5 jugadores deben ser distintos y tener los puntajes 5, 4, 3, 2 y 1',
          },
          { status: 400 },
        );
      }
    } else {
      const playerId = toInt(body.player_id, { min: 1, max: MAX_ID });
      if (playerId === null) {
        return NextResponse.json(
          { error: 'Jugador inválido' },
          { status: 400 },
        );
      }
      ballot = [{ playerId, points: 1 }];
    }

    // Sólo se puede votar a jugadores activos del plantel
    const ids = ballot.map((b) => b.playerId);
    const activeRows = await sql`
      SELECT COUNT(*)::int AS count FROM players
      WHERE id = ANY(${ids}::int[]) AND is_active = true
    `;
    if ((activeRows[0]?.count ?? 0) !== ids.length) {
      return NextResponse.json({ error: 'Jugador inválido' }, { status: 400 });
    }

    // Guardado atómico; la restricción UNIQUE impide votar dos veces
    await sql.transaction(
      ballot.map(
        (b) => sql`
          INSERT INTO votes (session_id, category, voter_token, player_id, points)
          VALUES (${sessionId}, ${category}, ${voterToken}, ${b.playerId}, ${b.points})
        `,
      ),
    );

    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    if (err instanceof BadRequestError) {
      return NextResponse.json(
        { error: 'Solicitud inválida' },
        { status: 400 },
      );
    }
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
