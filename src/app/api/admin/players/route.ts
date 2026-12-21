import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { getSql } from '@/lib/db';
import { getPlayersWithStats } from '@/lib/queries';
import { BadRequestError, cleanText, readJson, toInt } from '@/lib/security';

const POSITIONS = ['Arquero', 'Defensor', 'Mediocampista', 'Delantero'];

function unauthorized() {
  return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
}

/** Sólo URLs http(s) para la foto: evita javascript:, data:, etc. */
function cleanAvatarUrl(value: unknown): string | null | undefined {
  const raw = cleanText(value, 500);
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol === 'https:' || url.protocol === 'http:')
      return url.toString();
  } catch {
    // inválida
  }
  return undefined;
}

function parsePlayer(body: Record<string, unknown>) {
  const name = cleanText(body.name, 100);
  if (!name) return { error: 'El nombre es obligatorio' };
  const nickname = cleanText(body.nickname, 60) || null;

  let number: number | null = null;
  if (body.number !== undefined && body.number !== null && body.number !== '') {
    number = toInt(body.number, { min: 0, max: 999 });
    if (number === null)
      return { error: 'El dorsal debe ser un número entre 0 y 999' };
  }

  const positionRaw = cleanText(body.position, 30);
  const position = positionRaw
    ? POSITIONS.includes(positionRaw)
      ? positionRaw
      : undefined
    : null;
  if (position === undefined) return { error: 'Posición inválida' };

  const avatar_url = cleanAvatarUrl(body.avatar_url);
  if (avatar_url === undefined)
    return { error: 'La foto debe ser una URL http(s) válida' };

  const is_active =
    body.is_active !== undefined ? body.is_active === true : true;
  return {
    player: { name, nickname, number, position, avatar_url, is_active },
  };
}

function handleError(err: unknown, message: string) {
  if (err instanceof BadRequestError) {
    return NextResponse.json({ error: 'Solicitud inválida' }, { status: 400 });
  }
  console.error(err);
  return NextResponse.json({ error: message }, { status: 500 });
}

export async function GET() {
  if (!(await isAdminAuthenticated())) return unauthorized();
  try {
    const players = await getPlayersWithStats(false);
    return NextResponse.json({ players });
  } catch (err) {
    return handleError(err, 'Error obteniendo jugadores');
  }
}

export async function POST(req: Request) {
  if (!(await isAdminAuthenticated())) return unauthorized();
  try {
    const parsed = parsePlayer(await readJson(req));
    if (!parsed.player) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }
    const p = parsed.player;
    const sql = getSql();
    const [player] = await sql`
      INSERT INTO players (name, nickname, number, position, avatar_url, is_active)
      VALUES (${p.name}, ${p.nickname}, ${p.number}, ${p.position}, ${p.avatar_url}, ${p.is_active})
      RETURNING *
    `;
    return NextResponse.json({ player }, { status: 201 });
  } catch (err) {
    return handleError(err, 'Error creando jugador');
  }
}

export async function PATCH(req: Request) {
  if (!(await isAdminAuthenticated())) return unauthorized();
  try {
    const body = await readJson(req);
    const id = toInt(body.id, { min: 1, max: 2147483647 });
    if (id === null) {
      return NextResponse.json({ error: 'ID inválido' }, { status: 400 });
    }
    const parsed = parsePlayer(body);
    if (!parsed.player) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }
    const p = parsed.player;
    const sql = getSql();
    const [player] = await sql`
      UPDATE players
      SET
        name = ${p.name},
        nickname = ${p.nickname},
        number = ${p.number},
        position = ${p.position},
        avatar_url = ${p.avatar_url},
        is_active = ${p.is_active}
      WHERE id = ${id}
      RETURNING *
    `;
    if (!player) {
      return NextResponse.json(
        { error: 'Jugador no encontrado' },
        { status: 404 },
      );
    }
    return NextResponse.json({ player });
  } catch (err) {
    return handleError(err, 'Error actualizando jugador');
  }
}

export async function DELETE(req: Request) {
  if (!(await isAdminAuthenticated())) return unauthorized();
  try {
    const { searchParams } = new URL(req.url);
    const id = toInt(searchParams.get('id'), { min: 1, max: 2147483647 });
    if (id === null) {
      return NextResponse.json({ error: 'ID inválido' }, { status: 400 });
    }
    const sql = getSql();
    await sql`DELETE FROM players WHERE id = ${id}`;
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err, 'Error eliminando jugador');
  }
}
