import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { getSql } from '@/lib/db';
import { getMatchesWithStats } from '@/lib/queries';

interface StatInput {
  player_id: number;
  played: boolean;
  goals: number;
  assists: number;
  yellow_cards: number;
  red_cards: number;
}

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }
  const matches = await getMatchesWithStats();
  return NextResponse.json({ matches });
}

export async function POST(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }
  try {
    const body = await req.json();
    const match_date = typeof body?.match_date === 'string' ? body.match_date : '';
    const opponent = typeof body?.opponent === 'string' ? body.opponent.trim() : '';
    const goals_for = Number(body?.goals_for ?? 0);
    const goals_against = Number(body?.goals_against ?? 0);
    const notes = typeof body?.notes === 'string' ? body.notes.trim() || null : null;
    const stats: StatInput[] = Array.isArray(body?.stats) ? body.stats : [];

    if (!match_date || !opponent) {
      return NextResponse.json(
        { error: 'Fecha y rival son obligatorios' },
        { status: 400 }
      );
    }

    const sql = getSql();
    const [match] = await sql`
      INSERT INTO matches (match_date, opponent, goals_for, goals_against, notes)
      VALUES (${match_date}, ${opponent}, ${goals_for}, ${goals_against}, ${notes})
      RETURNING *
    `;

    for (const s of stats) {
      if (!s.played && s.goals === 0 && s.assists === 0 && s.yellow_cards === 0 && s.red_cards === 0) {
        continue;
      }
      await sql`
        INSERT INTO match_stats (match_id, player_id, played, goals, assists, yellow_cards, red_cards)
        VALUES (${match.id}, ${s.player_id}, ${Boolean(s.played)}, ${Number(s.goals || 0)}, ${Number(s.assists || 0)}, ${Number(s.yellow_cards || 0)}, ${Number(s.red_cards || 0)})
      `;
    }

    return NextResponse.json({ match }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Error creando partido' }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }
  try {
    const body = await req.json();
    const id = Number(body?.id);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: 'ID inválido' }, { status: 400 });
    }

    const match_date = typeof body?.match_date === 'string' ? body.match_date : '';
    const opponent = typeof body?.opponent === 'string' ? body.opponent.trim() : '';
    const goals_for = Number(body?.goals_for ?? 0);
    const goals_against = Number(body?.goals_against ?? 0);
    const notes = typeof body?.notes === 'string' ? body.notes.trim() || null : null;
    const stats: StatInput[] = Array.isArray(body?.stats) ? body.stats : [];

    if (!match_date || !opponent) {
      return NextResponse.json(
        { error: 'Fecha y rival son obligatorios' },
        { status: 400 }
      );
    }

    const sql = getSql();
    const [match] = await sql`
      UPDATE matches
      SET
        match_date = ${match_date},
        opponent = ${opponent},
        goals_for = ${goals_for},
        goals_against = ${goals_against},
        notes = ${notes}
      WHERE id = ${id}
      RETURNING *
    `;

    if (!match) {
      return NextResponse.json({ error: 'Partido no encontrado' }, { status: 404 });
    }

    await sql`DELETE FROM match_stats WHERE match_id = ${id}`;

    for (const s of stats) {
      if (!s.played && s.goals === 0 && s.assists === 0 && s.yellow_cards === 0 && s.red_cards === 0) {
        continue;
      }
      await sql`
        INSERT INTO match_stats (match_id, player_id, played, goals, assists, yellow_cards, red_cards)
        VALUES (${id}, ${s.player_id}, ${Boolean(s.played)}, ${Number(s.goals || 0)}, ${Number(s.assists || 0)}, ${Number(s.yellow_cards || 0)}, ${Number(s.red_cards || 0)})
      `;
    }

    return NextResponse.json({ match });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Error actualizando partido' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }
  try {
    const { searchParams } = new URL(req.url);
    const id = Number(searchParams.get('id'));
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: 'ID inválido' }, { status: 400 });
    }
    const sql = getSql();
    await sql`DELETE FROM matches WHERE id = ${id}`;
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Error eliminando partido' }, { status: 500 });
  }
}
