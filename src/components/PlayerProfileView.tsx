'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft, Calendar } from 'lucide-react';
import { AnimatedCounter } from './AnimatedCounter';
import type { PlayerMatchLog, PlayerWithStats } from '@/lib/types';

interface PlayerProfileViewProps {
  player: PlayerWithStats;
  matches: PlayerMatchLog[];
}

export function PlayerProfileView({ player, matches }: PlayerProfileViewProps) {
  const initials = player.name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 space-y-6">
      <Link
        href="/plantel"
        className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400 hover:text-emerald-400 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" /> Volver al plantel
      </Link>

      {/* Header FIFA / Broadcast */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/70 backdrop-blur-md p-6 sm:p-8"
      >
        <div className="pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full bg-emerald-500/15 blur-3xl" />

        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            {player.avatar_url ? (
              <img
                src={player.avatar_url}
                alt={player.name}
                className="h-20 w-20 sm:h-24 sm:w-24 rounded-2xl object-cover border border-slate-700"
              />
            ) : (
              <div className="flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-2xl border border-slate-700 bg-gradient-to-br from-slate-800 to-slate-900 font-display text-3xl font-extrabold text-white">
                {initials}
              </div>
            )}
            <div>
              <div className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
                {player.position ?? 'Jugador'}
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-white mt-0.5">
                {player.name}
              </h1>
              {player.nickname && (
                <p className="text-sm text-slate-400 mt-0.5">
                  &ldquo;{player.nickname}&rdquo;
                </p>
              )}
            </div>
          </div>

          <div className="font-display text-6xl sm:text-7xl font-extrabold text-slate-700/80 select-none">
            #{player.number ?? '--'}
          </div>
        </div>

        {/* Contadores animados */}
        <div className="mt-8 grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4 text-center">
            <AnimatedCounter
              value={player.matches_played}
              className="font-display text-4xl font-extrabold text-white"
            />
            <div className="text-[11px] uppercase tracking-wider text-slate-400 mt-1">
              Partidos
            </div>
          </div>
          <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-center">
            <AnimatedCounter
              value={player.goals}
              className="font-display text-4xl font-extrabold text-emerald-400"
            />
            <div className="text-[11px] uppercase tracking-wider text-emerald-300/80 mt-1">
              Goles
            </div>
          </div>
          <div className="rounded-2xl border border-cyan-500/25 bg-cyan-500/10 p-4 text-center">
            <AnimatedCounter
              value={player.assists}
              className="font-display text-4xl font-extrabold text-cyan-400"
            />
            <div className="text-[11px] uppercase tracking-wider text-cyan-300/80 mt-1">
              Asistencias
            </div>
          </div>
          <div className="rounded-2xl border border-amber-500/25 bg-amber-500/10 p-4 text-center">
            <AnimatedCounter
              value={player.yellow_cards}
              className="font-display text-4xl font-extrabold text-amber-400"
            />
            <div className="text-[11px] uppercase tracking-wider text-amber-300/80 mt-1">
              Amarillas
            </div>
          </div>
          <div className="col-span-2 sm:col-span-1 rounded-2xl border border-rose-500/25 bg-rose-500/10 p-4 text-center">
            <AnimatedCounter
              value={player.red_cards}
              className="font-display text-4xl font-extrabold text-rose-400"
            />
            <div className="text-[11px] uppercase tracking-wider text-rose-300/80 mt-1">
              Rojas
            </div>
          </div>
        </div>
      </motion.section>

      {/* Historial de partidos */}
      <section className="space-y-3">
        <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-white">
          Historial de Partidos ({matches.length})
        </h2>

        {matches.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-slate-400">
            Todavía no registra partidos jugados.
          </div>
        ) : (
          <div className="space-y-2.5">
            {matches.map((m) => (
              <div
                key={m.match_id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 px-5 py-4"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <Calendar className="h-3.5 w-3.5 text-emerald-400" />
                    <span>{m.match_date}</span>
                  </div>
                  <div className="font-semibold text-white mt-0.5">
                    vs {m.opponent}{' '}
                    <span className="font-display text-slate-400 ml-1">
                      ({m.goals_for}-{m.goals_against})
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-xs font-semibold uppercase tracking-wider">
                  <span className="text-emerald-400">{m.goals} G</span>
                  <span className="text-cyan-400">{m.assists} A</span>
                  {m.yellow_cards > 0 && (
                    <span className="text-amber-400">{m.yellow_cards} TA</span>
                  )}
                  {m.red_cards > 0 && (
                    <span className="text-rose-400">{m.red_cards} TR</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
