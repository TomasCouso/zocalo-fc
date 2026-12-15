'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import type { PlayerWithStats } from '@/lib/types';

const POSITION_STYLES: Record<string, string> = {
  Arquero: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  Defensor: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
  Mediocampista: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  Delantero: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
};

interface PlayerCardProps {
  player: PlayerWithStats;
  index?: number;
}

export function PlayerCard({ player, index = 0 }: PlayerCardProps) {
  const posStyle =
    POSITION_STYLES[player.position ?? ''] ??
    'bg-slate-800 text-slate-300 border-slate-700';

  const initials = player.name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.04, 0.35) }}
      whileHover={{ y: -4, scale: 1.015 }}
      whileTap={{ scale: 0.985 }}
    >
      <Link
        href={`/jugador/${player.id}`}
        className="group relative block overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70 backdrop-blur-md p-5 transition-all hover:border-emerald-500/50 hover:shadow-[0_0_28px_rgba(16,185,129,0.16)]"
      >
        {/* Brillo sutil estilo Ultimate Team */}
        <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-emerald-500/10 blur-2xl transition-opacity group-hover:bg-emerald-500/20" />

        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            {player.avatar_url ? (
              <img
                src={player.avatar_url}
                alt={player.name}
                className="h-14 w-14 rounded-xl object-cover border border-slate-700"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-slate-700 bg-gradient-to-br from-slate-800 to-slate-900 font-display text-xl font-bold text-slate-200">
                {initials}
              </div>
            )}
            <div>
              <h3 className="font-semibold text-white group-hover:text-emerald-300 transition-colors leading-tight">
                {player.name}
              </h3>
              {player.nickname && (
                <p className="text-xs text-slate-400 mt-0.5">
                  &ldquo;{player.nickname}&rdquo;
                </p>
              )}
              {player.position && (
                <span
                  className={`mt-2 inline-block rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${posStyle}`}
                >
                  {player.position}
                </span>
              )}
            </div>
          </div>

          <div className="font-display text-4xl font-extrabold leading-none text-slate-600 group-hover:text-emerald-400/80 transition-colors">
            {player.number ?? '--'}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-4 gap-2 border-t border-slate-800/80 pt-3.5 text-center">
          <div>
            <div className="font-display text-xl font-bold text-white">
              {player.matches_played}
            </div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">
              PJ
            </div>
          </div>
          <div>
            <div className="font-display text-xl font-bold text-emerald-400">
              {player.goals}
            </div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">
              Goles
            </div>
          </div>
          <div>
            <div className="font-display text-xl font-bold text-cyan-400">
              {player.assists}
            </div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">
              Asist
            </div>
          </div>
          <div>
            <div className="font-display text-xl font-bold text-amber-400">
              {player.yellow_cards}
              {player.red_cards > 0 && (
                <span className="text-rose-500">/{player.red_cards}</span>
              )}
            </div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">
              Tarj
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
