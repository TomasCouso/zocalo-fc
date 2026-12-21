'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  Trophy,
  Sparkles,
  ArrowUp,
  ArrowDown,
  UserX,
} from 'lucide-react';
import {
  CATEGORY_INFO,
  isVoterToken,
  type GalaCategory,
  type GalaStatus,
} from '@/lib/gala';

interface PlayerOption {
  id: number;
  name: string;
  nickname: string | null;
  number: number | null;
  position: string | null;
}

interface VoterState {
  session: {
    id: number;
    code: string;
    title: string;
    status: GalaStatus;
    current_category: GalaCategory;
  } | null;
  players: PlayerOption[];
  hasJoined: boolean;
  hasVoted: boolean;
  isKicked?: boolean;
}

function categoryTitle(cat: GalaCategory): string {
  if (cat === 'PENALES') return 'Top 5 Penales (5-4-3-2-1)';
  return CATEGORY_INFO[cat]?.label ?? cat;
}

export default function VotarPage() {
  const [voterToken, setVoterToken] = useState<string>('');
  const [state, setState] = useState<VoterState | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [joining, setJoining] = useState(false);

  const [selectedPlayerId, setSelectedPlayerId] = useState<number | null>(null);
  const [penalesOrder, setPenalesOrder] = useState<number[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let token = localStorage.getItem('zocalo_voter_token');
    if (!isVoterToken(token)) {
      token = crypto.randomUUID();
      localStorage.setItem('zocalo_voter_token', token);
    }
    setVoterToken(token);
  }, []);

  useEffect(() => {
    if (!voterToken) return;
    let active = true;
    async function poll() {
      try {
        const res = await fetch(
          `/api/gala/state?voter_token=${encodeURIComponent(voterToken)}`,
          { cache: 'no-store' },
        );
        if (!res.ok) return;
        const data = await res.json();
        if (active) setState(data);
      } catch {
        // ignore
      }
    }
    poll();
    const id = setInterval(poll, 2000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [voterToken]);

  // Reset local selection when category changes
  const currentCat = state?.session?.current_category;
  useEffect(() => {
    setSelectedPlayerId(null);
    setPenalesOrder([]);
    setErrorMsg('');
  }, [currentCat]);

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    if (!state?.session || !displayName.trim()) return;
    setJoining(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/gala/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: state.session.id,
          voter_token: voterToken,
          display_name: displayName.trim(),
        }),
      });
      if (res.ok) {
        setState((prev) => (prev ? { ...prev, hasJoined: true } : prev));
      } else {
        const data = await res.json().catch(() => ({}));
        setErrorMsg(data.error || 'No se pudo entrar a la sala');
      }
    } catch {
      setErrorMsg('Error de conexión');
    } finally {
      setJoining(false);
    }
  }

  function togglePenalesPlayer(playerId: number) {
    setPenalesOrder((prev) => {
      if (prev.includes(playerId)) {
        return prev.filter((id) => id !== playerId);
      }
      if (prev.length >= 5) return prev;
      return [...prev, playerId];
    });
  }

  function movePenalesPlayer(index: number, dir: -1 | 1) {
    setPenalesOrder((prev) => {
      const next = [...prev];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  async function handleSubmitVote() {
    if (!state?.session) return;
    setSubmitting(true);
    setErrorMsg('');
    try {
      const payload =
        state.session.current_category === 'PENALES'
          ? {
              session_id: state.session.id,
              category: 'PENALES',
              voter_token: voterToken,
              rankings: penalesOrder.map((pid, idx) => ({
                player_id: pid,
                points: 5 - idx,
              })),
            }
          : {
              session_id: state.session.id,
              category: state.session.current_category,
              voter_token: voterToken,
              player_id: selectedPlayerId,
            };

      const res = await fetch('/api/gala/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || 'Error enviando el voto');
        return;
      }
      setState((prev) => (prev ? { ...prev, hasVoted: true } : prev));
    } catch {
      setErrorMsg('Error de conexión, probá de nuevo');
    } finally {
      setSubmitting(false);
    }
  }

  if (!state) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center text-slate-400">
        Conectando con la Gala...
      </div>
    );
  }

  if (!state.session) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center space-y-3">
        <Trophy className="h-12 w-12 text-amber-400 mx-auto" />
        <h1 className="font-display text-3xl font-extrabold uppercase text-white">
          No hay gala activa
        </h1>
        <p className="text-sm text-slate-400">
          Cuando el admin abra la sala, vas a poder ingresar desde acá.
        </p>
      </div>
    );
  }

  const { session, players, hasJoined, hasVoted, isKicked } = state;

  return (
    <div className="mx-auto w-full max-w-md sm:max-w-2xl px-4 py-6 pb-24">
      <AnimatePresence mode="wait">
        {isKicked ? (
          <motion.div
            key="kicked"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="mx-auto max-w-md rounded-3xl border border-rose-500/30 bg-rose-500/10 p-8 text-center space-y-3 mt-8"
          >
            <UserX className="h-12 w-12 text-rose-400 mx-auto" />
            <h2 className="font-display text-3xl font-extrabold uppercase text-white">
              Fuera de la sala
            </h2>
            <p className="text-sm text-rose-200/80">
              El admin te sacó de esta votación. Si fue un error, hablá con él.
            </p>
          </motion.div>
        ) : !hasJoined ? (
          <motion.form
            key="join"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            onSubmit={handleJoin}
            className="mx-auto max-w-md rounded-3xl border border-slate-800 bg-slate-900/70 p-6 space-y-5 text-center mt-8"
          >
            <Trophy className="h-12 w-12 text-amber-400 mx-auto" />
            <div>
              <h1 className="font-display text-3xl font-extrabold uppercase text-white">
                {session.title}
              </h1>
              <p className="text-sm text-slate-400 mt-1">
                Ingresá tu nombre o apodo para entrar a la sala. Tu voto será
                100% anónimo.
              </p>
            </div>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Ej: Santi"
              required
              maxLength={30}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-center text-lg font-semibold text-white focus:border-emerald-500 focus:outline-none"
            />
            {errorMsg && <p className="text-xs text-rose-400">{errorMsg}</p>}
            <button
              type="submit"
              disabled={joining || !displayName.trim()}
              className="w-full rounded-xl bg-emerald-500 py-3.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
            >
              {joining ? 'Entrando...' : 'Entrar a la Gala'}
            </button>
          </motion.form>
        ) : session.status === 'LOBBY' ? (
          <motion.div
            key="lobby-wait"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="mx-auto max-w-md rounded-3xl border border-slate-800 bg-slate-900/70 p-8 text-center space-y-3 mt-8"
          >
            <Sparkles className="h-10 w-10 text-emerald-400 mx-auto animate-pulse" />
            <h2 className="font-display text-2xl font-bold uppercase text-white">
              ¡Ya estás adentro!
            </h2>
            <p className="text-sm text-slate-400">
              Mirá la pantalla principal. La votación arrancará en instantes.
            </p>
          </motion.div>
        ) : session.status === 'FINISHED' ? (
          <motion.div
            key="finished"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="mx-auto max-w-md rounded-3xl border border-amber-500/30 bg-amber-500/10 p-8 text-center space-y-3 mt-8"
          >
            <Trophy className="h-12 w-12 text-amber-400 mx-auto" />
            <h2 className="font-display text-3xl font-extrabold uppercase text-white">
              ¡Gracias por votar!
            </h2>
            <p className="text-sm text-amber-200/80">
              La gala terminó. Mirá la pantalla con todos los ganadores.
            </p>
          </motion.div>
        ) : session.status === 'RESULTS' ? (
          <motion.div
            key="results-wait"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="mx-auto max-w-md rounded-3xl border border-amber-500/30 bg-amber-500/10 p-8 text-center space-y-3 mt-8"
          >
            <Trophy className="h-12 w-12 text-amber-400 mx-auto" />
            <h2 className="font-display text-3xl font-extrabold uppercase text-white">
              ¡Mirá la pantalla!
            </h2>
            <p className="text-sm text-amber-200/80">
              Se están revelando los resultados de{' '}
              {categoryTitle(session.current_category)}.
            </p>
          </motion.div>
        ) : hasVoted ? (
          <motion.div
            key="voted"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="mx-auto max-w-md rounded-3xl border border-emerald-500/30 bg-emerald-500/10 p-8 text-center space-y-3 mt-8"
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-slate-950">
              <Check className="h-8 w-8" />
            </div>
            <h2 className="font-display text-3xl font-extrabold uppercase text-white">
              ¡Voto Registrado!
            </h2>
            <p className="text-sm text-emerald-200/80">
              Esperando que el resto termine de votar...
            </p>
          </motion.div>
        ) : (
          <motion.div
            key={`vote-${session.current_category}`}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            className="space-y-4"
          >
            <div className="text-center space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-400">
                Votación en Curso
              </span>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-white">
                {categoryTitle(session.current_category)}
              </h1>
              <p className="text-xs text-slate-400">
                {CATEGORY_INFO[session.current_category]?.subtitle}
              </p>
            </div>

            {session.current_category === 'PENALES' ? (
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3.5 space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Tu Top 5 ({penalesOrder.length}/5)
                  </div>
                  {penalesOrder.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Tocá 5 jugadores abajo en orden de preferencia.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {penalesOrder.map((pid, idx) => {
                        const p = players.find((x) => x.id === pid);
                        if (!p) return null;
                        return (
                          <motion.div
                            layout
                            key={pid}
                            className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-display text-lg font-bold text-amber-400">
                                {idx + 1}.º ({5 - idx} pts)
                              </span>
                              <span className="text-sm font-semibold text-white">
                                {p.name}
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => movePenalesPlayer(idx, -1)}
                                disabled={idx === 0}
                                className="rounded p-1 text-slate-300 hover:bg-slate-800 disabled:opacity-30"
                              >
                                <ArrowUp className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => movePenalesPlayer(idx, 1)}
                                disabled={idx === penalesOrder.length - 1}
                                className="rounded p-1 text-slate-300 hover:bg-slate-800 disabled:opacity-30"
                              >
                                <ArrowDown className="h-4 w-4" />
                              </button>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {players.map((p) => {
                    const rankIdx = penalesOrder.indexOf(p.id);
                    const isSelected = rankIdx !== -1;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => togglePenalesPlayer(p.id)}
                        className={`rounded-2xl border p-3 text-left transition-all ${
                          isSelected
                            ? 'border-emerald-500 bg-emerald-500/20 text-white'
                            : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-display text-lg font-bold text-slate-400">
                            #{p.number ?? '--'}
                          </span>
                          {isSelected && (
                            <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                              {rankIdx + 1}.º
                            </span>
                          )}
                        </div>
                        <div className="font-semibold text-sm mt-1 truncate">
                          {p.name}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {errorMsg && (
                  <p className="text-xs text-rose-400 text-center">
                    {errorMsg}
                  </p>
                )}

                <div className="sticky bottom-0 -mx-4 bg-gradient-to-t from-[#070b12] via-[#070b12]/95 to-transparent px-4 pb-4 pt-6">
                  <button
                    type="button"
                    disabled={submitting || penalesOrder.length !== 5}
                    onClick={handleSubmitVote}
                    className="w-full rounded-xl bg-emerald-500 py-3.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                  >
                    {submitting
                      ? 'Enviando...'
                      : `Confirmar Top 5 (${penalesOrder.length}/5)`}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {players.map((p) => {
                    const selected = selectedPlayerId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedPlayerId(p.id)}
                        className={`rounded-2xl border p-3.5 text-left transition-all ${
                          selected
                            ? 'border-emerald-500 bg-emerald-500/20 text-white shadow-[0_0_20px_rgba(16,185,129,0.2)]'
                            : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <div className="font-display text-xl font-bold text-slate-400">
                          #{p.number ?? '--'}
                        </div>
                        <div className="font-semibold text-sm mt-1 truncate">
                          {p.name}
                        </div>
                        {p.nickname && (
                          <div className="text-[11px] text-slate-400 truncate">
                            &ldquo;{p.nickname}&rdquo;
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {errorMsg && (
                  <p className="text-xs text-rose-400 text-center">
                    {errorMsg}
                  </p>
                )}

                <div className="sticky bottom-0 -mx-4 bg-gradient-to-t from-[#070b12] via-[#070b12]/95 to-transparent px-4 pb-4 pt-6">
                  <button
                    type="button"
                    disabled={submitting || !selectedPlayerId}
                    onClick={handleSubmitVote}
                    className="w-full rounded-xl bg-emerald-500 py-3.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                  >
                    {submitting ? 'Enviando...' : 'Confirmar Voto'}
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
