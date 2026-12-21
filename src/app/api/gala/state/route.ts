import { NextResponse, connection } from 'next/server';
import { ensureGalaSchema, getSql } from '@/lib/db';
import { GALA_CATEGORIES, isVoterToken, type GalaResultRow } from '@/lib/gala';

export async function GET(req: Request) {
  await connection();
  const { searchParams } = new URL(req.url);
  const rawToken = searchParams.get('voter_token')?.trim();
  const voterToken = isVoterToken(rawToken) ? rawToken : null;

  try {
    const sql = getSql();
    await ensureGalaSchema();

    const sessions = await sql`
      SELECT id, code, title, status, current_category, updated_at::text AS updated_at
      FROM voting_sessions
      ORDER BY id DESC
      LIMIT 1
    `;

    if (sessions.length === 0) {
      return NextResponse.json({ session: null });
    }

    const session = sessions[0];

    const [participants, voteCountRows, players] = await Promise.all([
      sql`
        SELECT id, display_name, joined_at::text AS joined_at
        FROM session_participants
        WHERE session_id = ${session.id} AND kicked = FALSE
        ORDER BY joined_at ASC
      `,
      sql`
        SELECT COUNT(DISTINCT v.voter_token)::int AS count
        FROM votes v
        JOIN session_participants sp
          ON sp.session_id = v.session_id
         AND sp.voter_token = v.voter_token
         AND sp.kicked = FALSE
        WHERE v.session_id = ${session.id} AND v.category = ${session.current_category}
      `,
      sql`
        SELECT id, name, nickname, number, position, avatar_url
        FROM players
        WHERE is_active = true
        ORDER BY number ASC NULLS LAST, name ASC
      `,
    ]);

    let hasJoined = false;
    let hasVoted = false;
    let isKicked = false;

    if (voterToken) {
      const [joinedRows, votedRows] = await Promise.all([
        sql`
          SELECT kicked FROM session_participants
          WHERE session_id = ${session.id} AND voter_token = ${voterToken}
          LIMIT 1
        `,
        sql`
          SELECT 1 FROM votes
          WHERE session_id = ${session.id}
            AND category = ${session.current_category}
            AND voter_token = ${voterToken}
          LIMIT 1
        `,
      ]);
      isKicked = joinedRows.length > 0 && Boolean(joinedRows[0].kicked);
      hasJoined = joinedRows.length > 0 && !isKicked;
      hasVoted = votedRows.length > 0;
    }

    let results: GalaResultRow[] = [];
    // Ganadores de todas las categorías, para el resumen final
    const summary: Partial<Record<string, GalaResultRow[]>> = {};

    if (session.status === 'RESULTS') {
      const resultRows = await sql`
        SELECT
          p.id AS player_id,
          p.name,
          p.nickname,
          p.number,
          p.position,
          COALESCE(SUM(v.points), 0)::int AS total_points,
          COUNT(v.id)::int AS vote_count
        FROM votes v
        JOIN players p ON p.id = v.player_id
        WHERE v.session_id = ${session.id} AND v.category = ${session.current_category}
        GROUP BY p.id
        ORDER BY total_points DESC, vote_count DESC, p.name ASC
      `;
      results = resultRows as GalaResultRow[];
    }

    if (session.status === 'FINISHED') {
      const summaryRows = await sql`
        SELECT
          v.category,
          p.id AS player_id,
          p.name,
          p.nickname,
          p.number,
          p.position,
          COALESCE(SUM(v.points), 0)::int AS total_points,
          COUNT(v.id)::int AS vote_count
        FROM votes v
        JOIN players p ON p.id = v.player_id
        WHERE v.session_id = ${session.id}
        GROUP BY v.category, p.id
        ORDER BY v.category, total_points DESC, vote_count DESC, p.name ASC
      `;
      for (const cat of GALA_CATEGORIES) {
        const rows = summaryRows
          .filter((r) => r.category === cat)
          .map((r) => ({
            player_id: r.player_id,
            name: r.name,
            nickname: r.nickname,
            number: r.number,
            position: r.position,
            total_points: r.total_points,
            vote_count: r.vote_count,
          })) as GalaResultRow[];
        if (rows.length > 0) {
          summary[cat] = rows.slice(0, cat === 'PENALES' ? 5 : 3);
        }
      }
    }

    return NextResponse.json({
      session,
      participants,
      participantCount: participants.length,
      voteCount: voteCountRows[0]?.count ?? 0,
      players,
      hasJoined,
      hasVoted,
      isKicked,
      results,
      summary,
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: 'Error obteniendo estado de la gala' },
      { status: 500 },
    );
  }
}
