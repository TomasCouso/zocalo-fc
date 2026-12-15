import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { getSql } from '@/lib/db';
import { getPlayersWithStats } from '@/lib/queries';

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }
  const players = await getPlayersWithStats(false);
  return NextResponse.json({ players });
}

export async function POST(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }
  try {
    const body = await req.json();
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    if (!name) {
      return NextResponse.json({ error: 'El nombre es obligatorio' }, { status: 400 });
    }
    const nickname = typeof body?.nickname === 'string' ? body.nickname.trim() || null : null;
    const number = body?.number !== undefined && body?.number !== '' && body?.number !== null ? Number(body.number) : null;
    const position = typeof body?.position === 'string' ? body.position.trim() || null : null;
    const avatar_url = typeof body?.avatar_url === 'string' ? body.avatar_url.trim() || null : null;
    const is_active = body?.is_active !== undefined ? Boolean(body.is_active) : true;

    const sql = getSql();
    const [player] = await sql`
      INSERT INTO players (name, nickname, number, position, avatar_url, is_active)
      VALUES (${name}, ${nickname}, ${number}, ${position}, ${avatar_url}, ${is_active})
      RETURNING *
    `;
    return NextResponse.json({ player }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Error creando jugador' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }
  try {
    const body = await req.json();
    const id = Number(body?.id);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: 'ID inválido' }, { status: 400 });
    }
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    if (!name) {
      return NextResponse.json({ error: 'El nombre es obligatorio' }, { status: 400 });
    }
    const nickname = typeof body?.nickname === 'string' ? body.nickname.trim() || null : null;
    const number = body?.number !== undefined && body?.number !== '' && body?.number !== null ? Number(body.number) : null;
    const position = typeof body?.position === 'string' ? body.position.trim() || null : null;
    const avatar_url = typeof body?.avatar_url === 'string' ? body.avatar_url.trim() || null : null;
    const is_active = body?.is_active !== undefined ? Boolean(body.is_active) : true;

    const sql = getSql();
    const [player] = await sql`
      UPDATE players
      SET
        name = ${name},
        nickname = ${nickname},
        number = ${number},
        position = ${position},
        avatar_url = ${avatar_url},
        is_active = ${is_active}
      WHERE id = ${id}
      RETURNING *
    `;
    if (!player) {
      return NextResponse.json({ error: 'Jugador no encontrado' }, { status: 404 });
    }
    return NextResponse.json({ player });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Error actualizando jugador' }, { status: 500 });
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
    await sql`DELETE FROM players WHERE id = ${id}`;
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Error eliminando jugador' }, { status: 500 });
  }
}
