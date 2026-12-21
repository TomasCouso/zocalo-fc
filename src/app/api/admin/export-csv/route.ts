import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { getPlayersWithStats } from '@/lib/queries';

function escapeCsv(val: string | number | boolean | null): string {
  if (val === null || val === undefined) return '';
  let str = String(val);
  // Evita inyección de fórmulas al abrir el CSV en Excel / Google Sheets
  if (typeof val === 'string' && /^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (
    str.includes(',') ||
    str.includes('"') ||
    str.includes('\n') ||
    str.includes('\r')
  ) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }

  const players = await getPlayersWithStats(false);
  const headers = [
    'ID',
    'Nombre',
    'Apodo',
    'Dorsal',
    'Posicion',
    'Activo',
    'PJ',
    'Goles',
    'Asistencias',
    'Amarillas',
    'Rojas',
  ];

  const rows = players.map((p) =>
    [
      p.id,
      p.name,
      p.nickname ?? '',
      p.number ?? '',
      p.position ?? '',
      p.is_active ? 'Si' : 'No',
      p.matches_played,
      p.goals,
      p.assists,
      p.yellow_cards,
      p.red_cards,
    ]
      .map(escapeCsv)
      .join(','),
  );

  const csv = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');

  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition':
        'attachment; filename="zocalo-fc-estadisticas.csv"',
    },
  });
}
