'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import confetti from 'canvas-confetti';
import { Trophy, Users, Sparkles, Flame, Target } from 'lucide-react';

interface GalaState {
  session: {
    id: number;
    code: string;
    title: string;
    status: 'LOBBY' | 'VOTING' | 'RESULTS' | 'FINISHED';
    current_category: 'MVP' | 'BIDON' | 'REVELACION' | 'PENALES';
  } | null;
  participants: Array<{ id: number; display_name: string }>;
  participantCount: number;
  voteCount: number;
  results: Array<{
    player_id: number;
    name: string;
    nickname: string | null;
    number: number | null;
    position: string | null;
    total_points: number;
    vote_count: number;
  }>;
}

const CATEGORY_META: Record<
  string,
  { label: string; subtitle: string; color: string; icon: typeof Trophy }
> = {
  MVP: {
    label: 'MVP de la Temporada',
    subtitle: 'El jugador más valioso del año',
    color: 'text-amber-400',
    icon: Trophy,
  },
  BIDON: {
    label: 'Premio Bidón',
    subtitle: 'El que más se merece el bidón de agua',
    color: 'text-rose-400',
    icon: Flame,
  },
  REVELACION: {
    label: 'Jugador Revelación',
    subtitle: 'La gran sorpresa de la temporada',
    color: 'text-cyan-400',
    icon: Sparkles,
  },
  PENALES: {
    label: 'Top 5 Pateadores de Penales',
    subtitle: 'Los 5 elegidos para definir una final (5-4-3-2-1 pts)',
    color: 'text-emerald-400',
    icon: Target,
  },
};

export default function ProyectarPage() {
  const [state, setState] = useState<GalaState | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [revealedKey, setRevealedKey] = useState<string>('');
  const [origin, setOrigin] = useState('');
  const confettiFiredRef = useRef<string>('');

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    let active = true;
    async function poll() {
      try {
        const res = await fetch('/api/gala/state', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (active) setState(data);
      } catch {
        // ignore transient network errors
      }
    }
    poll();
    const id = setInterval(poll, 2000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  const session = state?.session ?? null;
  const currentKey = session
    ? `${session.id}-${session.current_category}-${session.status}`
    : '';

  const sessionStatus = session?.status;

  // Cuenta regresiva dramática 3... 2... 1... al entrar a RESULTS
  useEffect(() => {
    if (sessionStatus !== 'RESULTS') {
      setCountdown(null);
      return;
    }
    if (revealedKey === currentKey) return;

    setCountdown(3);
    const t1 = setTimeout(() => setCountdown(2), 900);
    const t2 = setTimeout(() => setCountdown(1), 1800);
    const t3 = setTimeout(() => {
      setCountdown(null);
      setRevealedKey(currentKey);
      if (confettiFiredRef.current !== currentKey) {
        confettiFiredRef.current = currentKey;
        confetti({
          particleCount: 140,
          spread: 90,
          origin: { y: 0.6 },
        });
      }
    }, 2700);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [sessionStatus, currentKey, revealedKey]);

  if (!state) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090D16] text-slate-400">
        Conectando con la Gala...
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#090D16] p-8 text-center">
        <Trophy className="h-16 w-16 text-amber-400 mb-4" />
        <h1 className="font-display text-5xl font-extrabold uppercase text-white">
          Gala Zócalo FC
        </h1>
        <p className="mt-3 text-lg text-slate-400">
          Esperando que el administrador inicie una sesión desde /admin.
        </p>
      </div>
    );
  }

  const voteUrl = origin ? `${origin}/votar` : '/votar';
  const catMeta = CATEGORY_META[session.current_category] ?? CATEGORY_META.MVP;
  const CatIcon = catMeta.icon;
  const maxPoints =
    state.results.length > 0
      ? Math.max(...state.results.map((r) => r.total_points), 1)
      : 1;

  return (
    <div className="min-h-screen bg-[#090D16] p-6 sm:p-10 flex flex-col justify-between relative overflow-hidden">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-slate-800/80 pb-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
            Código: {session.code}
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-white">
            {session.title}
          </h1>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-2">
          <Users className="h-5 w-5 text-emerald-400" />
          <span className="font-display text-2xl font-bold text-white">
            {state.participantCount}
          </span>
          <span className="text-xs uppercase tracking-wider text-slate-400">
            conectados
          </span>
        </div>
      </header>

      {/* Main Stage */}
      <main className="my-auto py-8">
        <AnimatePresence mode="wait">
          {session.status === 'LOBBY' && (
            <motion.div
              key="lobby"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="grid gap-10 lg:grid-cols-2 items-center max-w-5xl mx-auto"
            >
              <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-800 bg-slate-900/70 p-8 text-center">
                <div className="rounded-2xl bg-white p-4 shadow-2xl">
                  <QRCodeSVG value={voteUrl} size={240} />
                </div>
                <p className="mt-5 font-display text-2xl font-bold uppercase text-white">
                  Escaneá para unirte
                </p>
                <p className="text-sm text-emerald-400 mt-1">{voteUrl}</p>
              </div>

              <div className="space-y-4">
                <h2 className="font-display text-3xl font-bold uppercase text-white">
                  Sala de Espera ({state.participantCount})
                </h2>
                <div className="flex flex-wrap gap-2.5">
                  {state.participants.map((p) => (
                    <motion.span
                      key={p.id}
                      initial={{ opacity: 0, scale: 0.5 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                      className="rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-4 py-2 text-base font-semibold text-emerald-200"
                    >
                      {p.display_name}
                    </motion.span>
                  ))}
                  {state.participants.length === 0 && (
                    <p className="text-slate-400">
                      Esperando a los primeros jugadores...
                    </p>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {session.status === 'VOTING' && (
            <motion.div
              key="voting"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-3xl mx-auto text-center space-y-8"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-emerald-400">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-ping" />
                Votación Abierta
              </div>

              <div className="space-y-2">
                <CatIcon className={`h-16 w-16 mx-auto ${catMeta.color}`} />
                <h2 className="font-display text-5xl sm:text-6xl font-extrabold uppercase text-white">
                  {catMeta.label}
                </h2>
                <p className="text-lg text-slate-400">{catMeta.subtitle}</p>
              </div>

              {/* Barra de progreso en vivo */}
              <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-6 space-y-3">
                <div className="flex justify-between items-baseline">
                  <span className="text-sm uppercase tracking-wider text-slate-400">
                    Votos recibidos
                  </span>
                  <span className="font-display text-4xl font-extrabold text-emerald-400">
                    {state.voteCount} / {Math.max(state.participantCount, 1)}
                  </span>
                </div>
                <div className="h-5 w-full overflow-hidden rounded-full bg-slate-950 border border-slate-800">
                  <motion.div
                    className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400"
                    initial={{ width: 0 }}
                    animate={{
                      width: `${Math.min(
                        100,
                        (state.voteCount / Math.max(state.participantCount, 1)) * 100
                      )}%`,
                    }}
                    transition={{ type: 'spring', stiffness: 120 }}
                  />
                </div>
              </div>
            </motion.div>
          )}

          {(session.status === 'RESULTS' || session.status === 'FINISHED') && (
            <motion.div
              key="results"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="max-w-4xl mx-auto space-y-6"
            >
              {countdown !== null ? (
                <div className="py-20 text-center">
                  <motion.div
                    key={countdown}
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: 1.2, opacity: 1 }}
                    exit={{ scale: 1.8, opacity: 0 }}
                    transition={{ duration: 0.5 }}
                    className="font-display text-9xl font-extrabold text-amber-400"
                  >
                    {countdown}
                  </motion.div>
                  <p className="mt-4 text-xl uppercase tracking-widest text-slate-400">
                    Revelando resultados...
                  </p>
                </div>
              ) : (
                <>
                  <div className="text-center space-y-1">
                    <div className="text-xs font-bold uppercase tracking-widest text-amber-400">
                      Resultados Oficiales
                    </div>
                    <h2 className="font-display text-4xl sm:text-5xl font-extrabold uppercase text-white">
                      {catMeta.label}
                    </h2>
                  </div>

                  <div className="space-y-3">
                    {state.results.slice(0, 8).map((r, idx) => {
                      const isPenalesTop5 =
                        session.current_category === 'PENALES' && idx < 5;
                      const isWinner = idx === 0;
                      const pct = Math.round((r.total_points / maxPoints) * 100);

                      return (
                        <motion.div
                          key={r.player_id}
                          initial={{ opacity: 0, x: -30 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.12 }}
                          className={`rounded-2xl border p-4 ${
                            isWinner
                              ? 'border-amber-400/60 bg-amber-500/15 shadow-[0_0_30px_rgba(245,158,11,0.2)]'
                              : isPenalesTop5
                                ? 'border-emerald-500/40 bg-emerald-500/10'
                                : 'border-slate-800 bg-slate-900/70'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-3">
                              <span
                                className={`font-display text-3xl font-extrabold w-9 ${
                                  isWinner
                                    ? 'text-amber-400'
                                    : isPenalesTop5
                                      ? 'text-emerald-400'
                                      : 'text-slate-500'
                                }`}
                              >
                                {idx + 1}.º
                              </span>
                              <div>
                                <span className="text-xl font-bold text-white">
                                  {r.name}
                                </span>
                                {isPenalesTop5 && (
                                  <span className="ml-2 rounded-md bg-emerald-500/20 border border-emerald-500/40 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-300">
                                    Elegido
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="font-display text-3xl font-extrabold text-white">
                              {r.total_points}{' '}
                              <span className="text-sm font-normal text-slate-400">
                                {session.current_category === 'PENALES'
                                  ? 'pts'
                                  : 'votos'}
                              </span>
                            </div>
                          </div>

                          <div className="h-3 w-full overflow-hidden rounded-full bg-slate-950">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${pct}%` }}
                              transition={{
                                duration: 0.7,
                                delay: idx * 0.12 + 0.15,
                                ease: 'easeOut',
                              }}
                              className={`h-full ${
                                isWinner
                                  ? 'bg-amber-400'
                                  : isPenalesTop5
                                    ? 'bg-emerald-400'
                                    : 'bg-slate-600'
                              }`}
                            />
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="text-center text-xs text-slate-500">
        Votación anónima en vivo • Zócalo FC
      </footer>
    </div>
  );
}
