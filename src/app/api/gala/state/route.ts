import { NextResponse, connection } from 'next/server';
import { getSql } from '@/lib/db';

export async function GET(req: Request) {
  await connection();
  const { searchParams } = new URL(req.url);
  const voterToken = searchParams.get('voter_token')?.trim() || null;

  try {
    const sql = getSql();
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
        WHERE session_id = ${session.id}
        ORDER BY joined_at ASC
      `,
      sql`
        SELECT COUNT(DISTINCT voter_token)::int AS count
        FROM votes
        WHERE session_id = ${session.id} AND category = ${session.current_category}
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

    if (voterToken) {
      const joinedRows = await sql`
        SELECT 1 FROM session_participants
        WHERE session_id = ${session.id} AND voter_token = ${voterToken}
        LIMIT 1
      `;
      hasJoined = joinedRows.length > 0;

      const votedRows = await sql`
        SELECT 1 FROM votes
        WHERE session_id = ${session.id}
          AND category = ${session.current_category}
          AND voter_token = ${voterToken}
        LIMIT 1
      `;
      hasVoted = votedRows.length > 0;
    }

    let results: Array<{
      player_id: number;
      name: string;
      nickname: string | null;
      number: number | null;
      position: string | null;
      total_points: number;
      vote_count: number;
    }> = [];

    if (session.status === 'RESULTS' || session.status === 'FINISHED') {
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
      results = resultRows as typeof results;
    }

    return NextResponse.json({
      session,
      participants,
      participantCount: participants.length,
      voteCount: voteCountRows[0]?.count ?? 0,
      players,
      hasJoined,
      hasVoted,
      results,
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: 'Error obteniendo estado de la gala' },
      { status: 500 }
    );
  }
}