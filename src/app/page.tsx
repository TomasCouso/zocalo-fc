import Link from 'next/link';
import {
  Trophy,
  Target,
  Sparkles,
  Calendar,
  Users,
  ArrowRight,
  Vote,
  Tv,
} from 'lucide-react';
import { getMatchesWithStats, getPlayersWithStats } from '@/lib/queries';

export const instant = false;

export default async function HomePage() {
  const [players, matches] = await Promise.all([
    getPlayersWithStats(true),
    getMatchesWithStats(),
  ]);

  const totalMatches = matches.length;
  const wins = matches.filter((m) => m.goals_for > m.goals_against).length;
  const draws = matches.filter((m) => m.goals_for === m.goals_against).length;
  const losses = matches.filter((m) => m.goals_for < m.goals_against).length;
  const goalsFor = matches.reduce((acc, m) => acc + m.goals_for, 0);
  const goalsAgainst = matches.reduce((acc, m) => acc + m.goals_against, 0);

  const lastMatch = matches[0] ?? null;

  const topScorer = [...players].sort(
    (a, b) => b.goals - a.goals || b.assists - a.assists
  )[0];
  const topAssister = [...players].sort(
    (a, b) => b.assists - a.assists || b.goals - a.goals
  )[0];
  const mostPlayed = [...players].sort(
    (a, b) => b.matches_played - a.matches_played || b.goals - a.goals
  )[0];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-8">
      {/* Hero Broadcast */}
      <section className="relative overflow-hidden rounded-3xl border border-teal-900/60 bg-slate-900/75 backdrop-blur-md p-6 sm:p-10">
        <img
          src="/equipo.jpg"
          alt="Plantel Zócalo FC"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#070B12] via-[#070B12]/85 to-[#0D4A4E]/45" />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-3 max-w-xl">
            <div className="flex items-center gap-3">
              <img
                src="/escudo.png"
                alt="Escudo Zócalo FC"
                className="h-14 w-14 object-contain drop-shadow-[0_0_12px_rgba(227,199,138,0.3)]"
              />
              <div className="inline-flex items-center gap-2 rounded-full border border-[#E3C78A]/40 bg-[#E3C78A]/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-[#E3C78A]">
                <span className="h-2 w-2 rounded-full bg-teal-400 animate-pulse" />
                Temporada 2026 • En Vivo
              </div>
            </div>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-white">
              Zócalo FC <span className="text-[#E3C78A]">Broadcast</span>
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Estadísticas oficiales del plantel, historial de partidos fecha a fecha
              y la gala anual de premios en vivo.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/plantel"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition-colors"
              >
                <Users className="h-4 w-4" />
                Ver Plantel
              </Link>
              <Link
                href="/votar"
                className="inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/15 px-4 py-2.5 text-sm font-semibold text-amber-300 hover:bg-amber-500/25 transition-colors"
              >
                <Vote className="h-4 w-4" />
                Entrar a Votar
              </Link>
              <Link
                href="/proyectar"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800 transition-colors"
              >
                <Tv className="h-4 w-4" />
                Pantalla Gala
              </Link>
            </div>
          </div>

          {/* Resumen numérico */}
          <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-3 gap-3 shrink-0">
            <div className="rounded-2xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-center">
              <div className="font-display text-3xl font-bold text-white">
                {totalMatches}
              </div>
              <div className="text-[11px] uppercase tracking-wider text-slate-400">
                PJ
              </div>
            </div>
            <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-center">
              <div className="font-display text-3xl font-bold text-emerald-400">
                {wins}
              </div>
              <div className="text-[11px] uppercase tracking-wider text-emerald-300/80">
                Ganados
              </div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-center">
              <div className="font-display text-3xl font-bold text-slate-300">
                {draws}
              </div>
              <div className="text-[11px] uppercase tracking-wider text-slate-400">
                Empates
              </div>
            </div>
            <div className="rounded-2xl border border-rose-500/25 bg-rose-500/10 px-4 py-3 text-center">
              <div className="font-display text-3xl font-bold text-rose-400">
                {losses}
              </div>
              <div className="text-[11px] uppercase tracking-wider text-rose-300/80">
                Perdidos
              </div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-center">
              <div className="font-display text-3xl font-bold text-emerald-400">
                {goalsFor}
              </div>
              <div className="text-[11px] uppercase tracking-wider text-slate-400">
                Goles +
              </div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-center">
              <div className="font-display text-3xl font-bold text-slate-300">
                {goalsAgainst}
              </div>
              <div className="text-[11px] uppercase tracking-wider text-slate-400">
                Goles -
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Líderes de Temporada */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-white">
            Líderes de la Temporada
          </h2>
          <Link
            href="/plantel"
            className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-emerald-400 hover:text-emerald-300"
          >
            Plantel completo <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {topScorer && (
            <Link
              href={`/jugador/${topScorer.id}`}
              className="group rounded-2xl border border-slate-800 bg-slate-900/70 backdrop-blur-md p-5 hover:border-emerald-500/40 transition-all"
            >
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-emerald-400">
                <span className="flex items-center gap-1.5">
                  <Target className="h-4 w-4" /> Goleador
                </span>
                <span className="font-display text-2xl text-white">
                  {topScorer.goals} G
                </span>
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <div>
                  <div className="text-lg font-bold text-white group-hover:text-emerald-300 transition-colors">
                    {topScorer.name}
                  </div>
                  <div className="text-xs text-slate-400">
                    #{topScorer.number ?? '--'} • {topScorer.position}
                  </div>
                </div>
              </div>
            </Link>
          )}

          {topAssister && (
            <Link
              href={`/jugador/${topAssister.id}`}
              className="group rounded-2xl border border-slate-800 bg-slate-900/70 backdrop-blur-md p-5 hover:border-cyan-500/40 transition-all"
            >
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-cyan-400">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4" /> Asistidor
                </span>
                <span className="font-display text-2xl text-white">
                  {topAssister.assists} A
                </span>
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <div>
                  <div className="text-lg font-bold text-white group-hover:text-cyan-300 transition-colors">
                    {topAssister.name}
                  </div>
                  <div className="text-xs text-slate-400">
                    #{topAssister.number ?? '--'} • {topAssister.position}
                  </div>
                </div>
              </div>
            </Link>
          )}

          {mostPlayed && (
            <Link
              href={`/jugador/${mostPlayed.id}`}
              className="group rounded-2xl border border-slate-800 bg-slate-900/70 backdrop-blur-md p-5 hover:border-amber-500/40 transition-all"
            >
              <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-amber-400">
                <span className="flex items-center gap-1.5">
                  <Trophy className="h-4 w-4" /> Más Presencias
                </span>
                <span className="font-display text-2xl text-white">
                  {mostPlayed.matches_played} PJ
                </span>
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <div>
                  <div className="text-lg font-bold text-white group-hover:text-amber-300 transition-colors">
                    {mostPlayed.name}
                  </div>
                  <div className="text-xs text-slate-400">
                    #{mostPlayed.number ?? '--'} • {mostPlayed.position}
                  </div>
                </div>
              </div>
            </Link>
          )}
        </div>
      </section>

      {/* Último Partido */}
      {lastMatch && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-white">
              Último Partido
            </h2>
            <Link
              href="/partidos"
              className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-emerald-400 hover:text-emerald-300"
            >
              Ver historial <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 backdrop-blur-md p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Calendar className="h-3.5 w-3.5 text-emerald-400" />
                  <span>{lastMatch.match_date}</span>
                </div>
                <div className="mt-1 text-xl font-bold text-white">
                  Zócalo FC vs {lastMatch.opponent}
                </div>
                {lastMatch.notes && (
                  <p className="mt-1 text-sm text-slate-400">{lastMatch.notes}</p>
                )}
              </div>

              <div className="flex items-center gap-3 self-start sm:self-center rounded-2xl border border-slate-800 bg-slate-950/70 px-5 py-3">
                <span className="font-display text-4xl font-extrabold text-emerald-400">
                  {lastMatch.goals_for}
                </span>
                <span className="font-display text-2xl text-slate-600">-</span>
                <span className="font-display text-4xl font-extrabold text-slate-200">
                  {lastMatch.goals_against}
                </span>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
