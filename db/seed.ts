import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { neon } from '@neondatabase/serverless';

dotenv.config({ path: '.env.local' });
dotenv.config();

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('❌ Error: DATABASE_URL no está definida en .env');
  process.exit(1);
}

const sql = neon(databaseUrl);

const PLAYERS = [
  { name: 'Martín Gómez', nickname: 'El Pulpo', number: 1, position: 'Arquero' },
  { name: 'Lucas Fernández', nickname: 'Muralla', number: 2, position: 'Defensor' },
  { name: 'Santiago Rodríguez', nickname: 'Santi', number: 4, position: 'Defensor' },
  { name: 'Tomás Díaz', nickname: 'Tomi', number: 6, position: 'Defensor' },
  { name: 'Federico López', nickname: 'Fede', number: 5, position: 'Mediocampista' },
  { name: 'Mateo Silva', nickname: 'Mago', number: 10, position: 'Mediocampista' },
  { name: 'Julián Álvarez', nickname: 'Araña', number: 8, position: 'Mediocampista' },
  { name: 'Nicolás Pérez', nickname: 'Nico', number: 11, position: 'Mediocampista' },
  { name: 'Agustín Romero', nickname: 'Agus', number: 7, position: 'Delantero' },
  { name: 'Valentín Torres', nickname: 'Valen', number: 9, position: 'Delantero' },
  { name: 'Bruno Castro', nickname: 'Tanque', number: 19, position: 'Delantero' },
  { name: 'Joaquín Morales', nickname: 'Joaco', number: 14, position: 'Defensor' },
] as const;

const MATCHES = [
  {
    match_date: '2026-03-15',
    opponent: 'Deportivo Birra FC',
    goals_for: 4,
    goals_against: 2,
    notes: 'Gran debut de temporada bajo la lluvia. Doblete de Valen.',
    stats: [
      { number: 1, played: true, goals: 0, assists: 0, yellow_cards: 0, red_cards: 0 },
      { number: 2, played: true, goals: 0, assists: 0, yellow_cards: 1, red_cards: 0 },
      { number: 4, played: true, goals: 0, assists: 1, yellow_cards: 0, red_cards: 0 },
      { number: 5, played: true, goals: 0, assists: 1, yellow_cards: 0, red_cards: 0 },
      { number: 10, played: true, goals: 1, assists: 2, yellow_cards: 0, red_cards: 0 },
      { number: 8, played: true, goals: 1, assists: 0, yellow_cards: 0, red_cards: 0 },
      { number: 9, played: true, goals: 2, assists: 0, yellow_cards: 0, red_cards: 0 },
      { number: 7, played: true, goals: 0, assists: 0, yellow_cards: 0, red_cards: 0 },
    ],
  },
  {
    match_date: '2026-03-22',
    opponent: 'Atlético Tercero',
    goals_for: 2,
    goals_against: 2,
    notes: 'Empate agónico sobre la hora con gol de cabeza de Muralla.',
    stats: [
      { number: 1, played: true, goals: 0, assists: 0, yellow_cards: 0, red_cards: 0 },
      { number: 2, played: true, goals: 1, assists: 0, yellow_cards: 0, red_cards: 0 },
      { number: 6, played: true, goals: 0, assists: 0, yellow_cards: 1, red_cards: 0 },
      { number: 5, played: true, goals: 0, assists: 0, yellow_cards: 1, red_cards: 0 },
      { number: 10, played: true, goals: 0, assists: 1, yellow_cards: 0, red_cards: 0 },
      { number: 11, played: true, goals: 1, assists: 0, yellow_cards: 0, red_cards: 0 },
      { number: 9, played: true, goals: 0, assists: 1, yellow_cards: 0, red_cards: 0 },
      { number: 19, played: true, goals: 0, assists: 0, yellow_cards: 0, red_cards: 0 },
    ],
  },
  {
    match_date: '2026-03-29',
    opponent: 'Los Pibes del Fondo',
    goals_for: 1,
    goals_against: 3,
    notes: 'Partido trabado, nos costó en el segundo tiempo tras la expulsión.',
    stats: [
      { number: 1, played: true, goals: 0, assists: 0, yellow_cards: 0, red_cards: 0 },
      { number: 4, played: true, goals: 0, assists: 0, yellow_cards: 0, red_cards: 0 },
      { number: 14, played: true, goals: 0, assists: 0, yellow_cards: 1, red_cards: 1 },
      { number: 5, played: true, goals: 0, assists: 0, yellow_cards: 0, red_cards: 0 },
      { number: 8, played: true, goals: 0, assists: 1, yellow_cards: 0, red_cards: 0 },
      { number: 11, played: true, goals: 0, assists: 0, yellow_cards: 0, red_cards: 0 },
      { number: 7, played: true, goals: 1, assists: 0, yellow_cards: 0, red_cards: 0 },
      { number: 19, played: true, goals: 0, assists: 0, yellow_cards: 0, red_cards: 0 },
    ],
  },
  {
    match_date: '2026-04-05',
    opponent: 'Real Bañil',
    goals_for: 5,
    goals_against: 1,
    notes: 'Goleada histórica con hat-trick de Valen y asistencia mágica del 10.',
    stats: [
      { number: 1, played: true, goals: 0, assists: 0, yellow_cards: 0, red_cards: 0 },
      { number: 2, played: true, goals: 0, assists: 0, yellow_cards: 0, red_cards: 0 },
      { number: 6, played: true, goals: 0, assists: 1, yellow_cards: 0, red_cards: 0 },
      { number: 10, played: true, goals: 1, assists: 3, yellow_cards: 0, red_cards: 0 },
      { number: 8, played: true, goals: 0, assists: 1, yellow_cards: 0, red_cards: 0 },
      { number: 7, played: true, goals: 1, assists: 0, yellow_cards: 0, red_cards: 0 },
      { number: 9, played: true, goals: 3, assists: 0, yellow_cards: 0, red_cards: 0 },
      { number: 19, played: true, goals: 0, assists: 0, yellow_cards: 1, red_cards: 0 },
    ],
  },
];

async function run() {
  console.log('⚽ Inicializando esquema de base de datos...');
  const schemaPath = path.join(process.cwd(), 'db', 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf-8');

  // Ejecutar cada sentencia del schema.sql por separado
  const cleanedSql = schemaSql.replace(/--.*$/gm, '');

  const statements = cleanedSql
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  for (const stmt of statements) {
    await sql.query(stmt);
  }
  console.log('✅ Esquema verificado.');

  const existingPlayers = await sql`SELECT COUNT(*)::int AS count FROM players`;
  if (existingPlayers[0].count > 0) {
    console.log(`ℹ️ Ya existen ${existingPlayers[0].count} jugadores en la base. Limpiando para re-seed...`);
    await sql`TRUNCATE TABLE votes, session_participants, voting_sessions, match_stats, matches, players RESTART IDENTITY CASCADE`;
  }

  console.log('👥 Insertando 12 jugadores...');
  const playerMap = new Map<number, number>();
  for (const p of PLAYERS) {
    const [inserted] = await sql`
      INSERT INTO players (name, nickname, number, position, is_active)
      VALUES (${p.name}, ${p.nickname}, ${p.number}, ${p.position}, true)
      RETURNING id, number
    `;
    playerMap.set(inserted.number, inserted.id);
  }

  console.log('🏟️ Insertando 4 partidos y sus estadísticas...');
  for (const m of MATCHES) {
    const [match] = await sql`
      INSERT INTO matches (match_date, opponent, goals_for, goals_against, notes)
      VALUES (${m.match_date}, ${m.opponent}, ${m.goals_for}, ${m.goals_against}, ${m.notes})
      RETURNING id
    `;

    for (const s of m.stats) {
      const playerId = playerMap.get(s.number);
      if (!playerId) continue;
      await sql`
        INSERT INTO match_stats (match_id, player_id, played, goals, assists, yellow_cards, red_cards)
        VALUES (${match.id}, ${playerId}, ${s.played}, ${s.goals}, ${s.assists}, ${s.yellow_cards}, ${s.red_cards})
      `;
    }
  }

  console.log('🎉 Seed completado: 12 jugadores y 4 partidos cargados.');
}

run().catch((err) => {
  console.error('❌ Error ejecutando seed:', err);
  process.exit(1);
});
