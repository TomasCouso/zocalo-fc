import { getSql } from './db';
import type {
  MatchWithStats,
  PlayerMatchLog,
  PlayerWithStats,
} from './types';

export async function getPlayersWithStats(onlyActive = true): Promise<PlayerWithStats[]> {
  const sql = getSql();
  const rows = await sql`
    SELECT
      p.id,
      p.name,
      p.nickname,
      p.number,
      p.position,
      p.avatar_url,
      p.is_active,
      p.created_at::text AS created_at,
      COALESCE(SUM(CASE WHEN ms.played THEN 1 ELSE 0 END), 0)::int AS matches_played,
      COALESCE(SUM(ms.goals), 0)::int AS goals,
      COALESCE(SUM(ms.assists), 0)::int AS assists,
      COALESCE(SUM(ms.yellow_cards), 0)::int AS yellow_cards,
      COALESCE(SUM(ms.red_cards), 0)::int AS red_cards
    FROM players p
    LEFT JOIN match_stats ms ON ms.player_id = p.id
    WHERE (${onlyActive} = false OR p.is_active = true)
    GROUP BY p.id
    ORDER BY p.number ASC NULLS LAST, p.name ASC
  `;
  return rows as PlayerWithStats[];
}

export async function getPlayerByIdWithStats(id: number): Promise<{
  player: PlayerWithStats | null;
  matches: PlayerMatchLog[];
}> {
  const sql = getSql();
  const playerRows = await sql`
    SELECT
      p.id,
      p.name,
      p.nickname,
      p.number,
      p.position,
      p.avatar_url,
      p.is_active,
      p.created_at::text AS created_at,
      COALESCE(SUM(CASE WHEN ms.played THEN 1 ELSE 0 END), 0)::int AS matches_played,
      COALESCE(SUM(ms.goals), 0)::int AS goals,
      COALESCE(SUM(ms.assists), 0)::int AS assists,
      COALESCE(SUM(ms.yellow_cards), 0)::int AS yellow_cards,
      COALESCE(SUM(ms.red_cards), 0)::int AS red_cards
    FROM players p
    LEFT JOIN match_stats ms ON ms.player_id = p.id
    WHERE p.id = ${id}
    GROUP BY p.id
  `;

  if (playerRows.length === 0) {
    return { player: null, matches: [] };
  }

  const matchRows = await sql`
    SELECT
      m.id AS match_id,
      m.match_date::text AS match_date,
      m.opponent,
      m.goals_for,
      m.goals_against,
      ms.played,
      ms.goals,
      ms.assists,
      ms.yellow_cards,
      ms.red_cards
    FROM match_stats ms
    JOIN matches m ON m.id = ms.match_id
    WHERE ms.player_id = ${id} AND ms.played = true
    ORDER BY m.match_date DESC, m.id DESC
  `;

  return {
    player: playerRows[0] as PlayerWithStats,
    matches: matchRows as PlayerMatchLog[],
  };
}

export async function getMatchesWithStats(): Promise<MatchWithStats[]> {
  const sql = getSql();
  const matches = await sql`
    SELECT
      id,
      match_date::text AS match_date,
      opponent,
      goals_for,
      goals_against,
      notes,
      created_at::text AS created_at
    FROM matches
    ORDER BY match_date DESC, id DESC
  `;

  if (matches.length === 0) return [];

  const stats = await sql`
    SELECT
      ms.id,
      ms.match_id,
      ms.player_id,
      p.name AS player_name,
      p.nickname AS player_nickname,
      p.number AS player_number,
      p.position AS player_position,
      ms.played,
      ms.goals,
      ms.assists,
      ms.yellow_cards,
      ms.red_cards
    FROM match_stats ms
    JOIN players p ON p.id = ms.player_id
    WHERE ms.played = true
    ORDER BY ms.goals DESC, ms.assists DESC, p.number ASC NULLS LAST
  `;

  const statsByMatch = new Map<number, MatchWithStats['stats']>();
  for (const row of stats) {
    const list = statsByMatch.get(row.match_id as number) ?? [];
    list.push(row as MatchWithStats['stats'][number]);
    statsByMatch.set(row.match_id as number, list);
  }

  return matches.map((m) => ({
    ...(m as Omit<MatchWithStats, 'stats'>),
    stats: statsByMatch.get(m.id as number) ?? [],
  }));
}
