import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { getSql } from '@/lib/db';
import { getMatchesWithStats } from '@/lib/queries';
import { BadRequestError, cleanText, readJson, toInt } from '@/lib/security';

const MAX_ID = 2147483647;
const MAX_STATS = 100;

interface StatInput {
  player_id: number;
  played: boolean;
  goals: number;
  assists: number;
  yellow_cards: number;
  red_cards: number;
}

function unauthorized() {
  return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
}

function handleError(err: unknown, message: string) {
  if (err instanceof BadRequestError) {
    return NextResponse.json({ error: 'Solicitud inválida' }, { status: 400 });
  }
  if ((err as { code?: string })?.code === '23503') {
    return NextResponse.json(
      { error: 'Algún jugador de la planilla no existe' },
      { status: 400 },
    );
  }
  console.error(err);
  return NextResponse.json({ error: message }, { status: 500 });
}

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(value);
}

function parseMatch(body: Record<string, unknown>) {
  const match_date = cleanText(body.match_date, 10);
  if (!isValidDate(match_date)) return { error: 'Fecha inválida' };
  const opponent = cleanText(body.opponent, 100);
  if (!opponent) return { error: 'Fecha y rival son obligatorios' };
  const goals_for = toInt(body.goals_for ?? 0, { min: 0, max: 99 });
  const goals_against = toInt(body.goals_against ?? 0, { min: 0, max: 99 });
  if (goals_for === null || goals_against === null) {
    return { error: 'Los goles deben ser números entre 0 y 99' };
  }
  const notes = cleanText(body.notes, 1000) || null;

  if (body.stats !== undefined && !Array.isArray(body.stats)) {
    return { error: 'Estadísticas inválidas' };
  }
  const rawStats = (body.stats as unknown[] | undefined) ?? [];
  if (rawStats.length > MAX_STATS) return { error: 'Demasiadas estadísticas' };

  const stats: StatInput[] = [];
  const seen = new Set<number>();
  for (const raw of rawStats) {
    const s = (raw ?? {}) as Record<string, unknown>;
    const player_id = toInt(s.player_id, { min: 1, max: MAX_ID });
    const goals = toInt(s.goals ?? 0, { min: 0, max: 99 });
    const assists = toInt(s.assists ?? 0, { min: 0, max: 99 });
    const yellow_cards = toInt(s.yellow_cards ?? 0, { min: 0, max: 99 });
    const red_cards = toInt(s.red_cards ?? 0, { min: 0, max: 99 });
    if (
      player_id === null ||
      goals === null ||
      assists === null ||
      yellow_cards === null ||
      red_cards === null ||
      seen.has(player_id)
    ) {
      return { error: 'Estadísticas de jugador inválidas' };
    }
    seen.add(player_id);
    const played = s.played === true;
    if (
      !played &&
      goals === 0 &&
      assists === 0 &&
      yellow_cards === 0 &&
      red_cards === 0
    ) {
      continue;
    }
    stats.push({ player_id, played, goals, assists, yellow_cards, red_cards });
  }

  return {
    match: { match_date, opponent, goals_for, goals_against, notes },
    stats,
  };
}

export async function GET() {
  if (!(await isAdminAuthenticated())) return unauthorized();
  try {
    const matches = await getMatchesWithStats();
    return NextResponse.json({ matches });
  } catch (err) {
    return handleError(err, 'Error obteniendo partidos');
  }
}

export async function POST(req: Request) {
  if (!(await isAdminAuthenticated())) return unauthorized();
  try {
    const parsed = parseMatch(await readJson(req));
    if (!parsed.match) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }
    const m = parsed.match;
    const sql = getSql();
    const [match] = await sql`
      INSERT INTO matches (match_date, opponent, goals_for, goals_against, notes)
      VALUES (${m.match_date}, ${m.opponent}, ${m.goals_for}, ${m.goals_against}, ${m.notes})
      RETURNING *
    `;
    if (parsed.stats.length > 0) {
      await sql.transaction(
        parsed.stats.map(
          (s) => sql`
            INSERT INTO match_stats (match_id, player_id, played, goals, assists, yellow_cards, red_cards)
            VALUES (${match.id}, ${s.player_id}, ${s.played}, ${s.goals}, ${s.assists}, ${s.yellow_cards}, ${s.red_cards})
          `,
        ),
      );
    }
    return NextResponse.json({ match }, { status: 201 });
  } catch (err) {
    return handleError(err, 'Error creando partido');
  }
}

export async function PUT(req: Request) {
  if (!(await isAdminAuthenticated())) return unauthorized();
  try {
    const body = await readJson(req);
    const id = toInt(body.id, { min: 1, max: MAX_ID });
    if (id === null) {
      return NextResponse.json({ error: 'ID inválido' }, { status: 400 });
    }
    const parsed = parseMatch(body);
    if (!parsed.match) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }
    const m = parsed.match;
    const sql = getSql();

    // Todo en una transacción: si algo falla no se pierden las estadísticas
    const results = await sql.transaction([
      sql`
        UPDATE matches
        SET
          match_date = ${m.match_date},
          opponent = ${m.opponent},
          goals_for = ${m.goals_for},
          goals_against = ${m.goals_against},
          notes = ${m.notes}
        WHERE id = ${id}
        RETURNING *
      `,
      sql`DELETE FROM match_stats WHERE match_id = ${id}`,
      ...parsed.stats.map(
        (s) => sql`
          INSERT INTO match_stats (match_id, player_id, played, goals, assists, yellow_cards, red_cards)
          SELECT ${id}, ${s.player_id}, ${s.played}, ${s.goals}, ${s.assists}, ${s.yellow_cards}, ${s.red_cards}
          WHERE EXISTS (SELECT 1 FROM matches WHERE id = ${id})
        `,
      ),
    ]);
    const match = (results[0] as Record<string, unknown>[])[0];
    if (!match) {
      return NextResponse.json(
        { error: 'Partido no encontrado' },
        { status: 404 },
      );
    }
    return NextResponse.json({ match });
  } catch (err) {
    return handleError(err, 'Error actualizando partido');
  }
}

export async function DELETE(req: Request) {
  if (!(await isAdminAuthenticated())) return unauthorized();
  try {
    const { searchParams } = new URL(req.url);
    const id = toInt(searchParams.get('id'), { min: 1, max: MAX_ID });
    if (id === null) {
      return NextResponse.json({ error: 'ID inválido' }, { status: 400 });
    }
    const sql = getSql();
    await sql`DELETE FROM matches WHERE id = ${id}`;
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err, 'Error eliminando partido');
  }
}
