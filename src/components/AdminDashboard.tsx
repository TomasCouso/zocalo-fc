'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Shield,
  LogOut,
  Download,
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  Calendar,
  Users,
  RefreshCw,
  Tv,
  Clock,
} from 'lucide-react';
import { GalaControlPanel } from './GalaControlPanel';
import type { MatchWithStats, PlayerWithStats } from '@/lib/types';

interface StatDraft {
  player_id: number;
  name: string;
  number: number | null;
  played: boolean;
  goals: number;
  assists: number;
  yellow_cards: number;
  red_cards: number;
}

export function AdminDashboard({
  initialExpiresAt,
}: {
  initialExpiresAt: number | null;
}) {
  const [expiresAt, setExpiresAt] = useState<number | null>(initialExpiresAt);
  const authenticated = expiresAt !== null;
  // Se setea sólo en el navegador (dentro del efecto), nunca durante el prerender
  const [now, setNow] = useState<number | null>(null);
  const [sessionNotice, setSessionNotice] = useState('');
  const [pin, setPin] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState<'matches' | 'players' | 'gala'>('matches');
  const [players, setPlayers] = useState<PlayerWithStats[]>([]);
  const [matches, setMatches] = useState<MatchWithStats[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  // Match form state
  const [showMatchForm, setShowMatchForm] = useState(false);
  const [editingMatchId, setEditingMatchId] = useState<number | null>(null);
  const [matchDate, setMatchDate] = useState('');
  const [opponent, setOpponent] = useState('');
  const [goalsFor, setGoalsFor] = useState(0);
  const [goalsAgainst, setGoalsAgainst] = useState(0);
  const [notes, setNotes] = useState('');
  const [autoSyncGoals, setAutoSyncGoals] = useState(true);
  const [statsDraft, setStatsDraft] = useState<StatDraft[]>([]);
  const [savingMatch, setSavingMatch] = useState(false);

  // Player form state
  const [editingPlayerId, setEditingPlayerId] = useState<number | null>(null);
  const [pName, setPName] = useState('');
  const [pNickname, setPNickname] = useState('');
  const [pNumber, setPNumber] = useState('');
  const [pPosition, setPPosition] = useState('Mediocampista');
  const [pActive, setPActive] = useState(true);
  const [savingPlayer, setSavingPlayer] = useState(false);

  const handleSessionExpired = useCallback(() => {
    setSessionNotice('Tu sesión de admin venció. Ingresá el PIN de nuevo.');
    setExpiresAt(null);
  }, []);

  const loadData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [pRes, mRes] = await Promise.all([
        fetch('/api/admin/players'),
        fetch('/api/admin/matches'),
      ]);
      if (pRes.status === 401 || mRes.status === 401) {
        handleSessionExpired();
        return;
      }
      const pData = await pRes.json();
      const mData = await mRes.json();
      setPlayers(pData.players ?? []);
      setMatches(mData.matches ?? []);
    } finally {
      setLoadingData(false);
    }
  }, [handleSessionExpired]);

  useEffect(() => {
    if (authenticated) {
      loadData();
    }
  }, [authenticated, loadData]);

  // Cierre automático de la sesión de admin al vencer (1 h desde el login)
  useEffect(() => {
    if (expiresAt === null) return;
    const tick = () => {
      const current = Date.now();
      setNow(current);
      if (current >= expiresAt) {
        fetch('/api/admin/auth', { method: 'DELETE' }).catch(() => {});
        setSessionNotice('Tu sesión de admin venció. Ingresá el PIN de nuevo.');
        setExpiresAt(null);
      }
    };
    tick();
    const id = setInterval(tick, 15_000);
    return () => clearInterval(id);
  }, [expiresAt]);

  const minutesLeft =
    expiresAt !== null && now !== null
      ? Math.max(0, Math.ceil((expiresAt - now) / 60_000))
      : 60;

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setAuthError(data.error || 'PIN incorrecto');
        return;
      }
      const data = await res.json().catch(() => ({}));
      setSessionNotice('');
      setExpiresAt(
        typeof data.expiresAt === 'number'
          ? data.expiresAt
          : Date.now() + 60 * 60 * 1000,
      );
      setPin('');
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    await fetch('/api/admin/auth', { method: 'DELETE' });
    setSessionNotice('');
    setExpiresAt(null);
  }

  function openNewMatchForm() {
    setEditingMatchId(null);
    setMatchDate(new Date().toISOString().slice(0, 10));
    setOpponent('');
    setGoalsFor(0);
    setGoalsAgainst(0);
    setNotes('');
    setAutoSyncGoals(true);
    setStatsDraft(
      players
        .filter((p) => p.is_active)
        .map((p) => ({
          player_id: p.id,
          name: p.name,
          number: p.number,
          played: false,
          goals: 0,
          assists: 0,
          yellow_cards: 0,
          red_cards: 0,
        })),
    );
    setShowMatchForm(true);
  }

  function openEditMatchForm(match: MatchWithStats) {
    setEditingMatchId(match.id);
    setMatchDate(match.match_date.slice(0, 10));
    setOpponent(match.opponent);
    setGoalsFor(match.goals_for);
    setGoalsAgainst(match.goals_against);
    setNotes(match.notes ?? '');

    const statsByPlayer = new Map(match.stats.map((s) => [s.player_id, s]));
    const sumGoals = match.stats.reduce((acc, s) => acc + s.goals, 0);
    setAutoSyncGoals(sumGoals === match.goals_for);

    setStatsDraft(
      players.map((p) => {
        const existing = statsByPlayer.get(p.id);
        return {
          player_id: p.id,
          name: p.name,
          number: p.number,
          played: existing ? existing.played : false,
          goals: existing ? existing.goals : 0,
          assists: existing ? existing.assists : 0,
          yellow_cards: existing ? existing.yellow_cards : 0,
          red_cards: existing ? existing.red_cards : 0,
        };
      }),
    );
    setShowMatchForm(true);
  }

  function updatePlayerStat(
    playerId: number,
    field: 'played' | 'goals' | 'assists' | 'yellow_cards' | 'red_cards',
    deltaOrVal: number | boolean,
  ) {
    setStatsDraft((prev) => {
      const next = prev.map((s) => {
        if (s.player_id !== playerId) return s;
        if (field === 'played') {
          return { ...s, played: Boolean(deltaOrVal) };
        }
        const newVal = Math.max(
          0,
          (s[field] as number) + (deltaOrVal as number),
        );
        return {
          ...s,
          [field]: newVal,
          played: newVal > 0 ? true : s.played,
        };
      });

      if (field === 'goals' && autoSyncGoals) {
        const totalGoals = next.reduce((acc, s) => acc + s.goals, 0);
        setGoalsFor(totalGoals);
      }
      return next;
    });
  }

  const playerGoalsSum = statsDraft.reduce((acc, s) => acc + s.goals, 0);

  async function handleSaveMatch(e: React.FormEvent) {
    e.preventDefault();
    if (!opponent.trim()) return;
    setSavingMatch(true);
    try {
      const payload = {
        id: editingMatchId ?? undefined,
        match_date: matchDate,
        opponent: opponent.trim(),
        goals_for: goalsFor,
        goals_against: goalsAgainst,
        notes: notes.trim() || null,
        stats: statsDraft,
      };
      const res = await fetch('/api/admin/matches', {
        method: editingMatchId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.status === 401) {
        handleSessionExpired();
        return;
      }
      if (res.ok) {
        setShowMatchForm(false);
        await loadData();
      }
    } finally {
      setSavingMatch(false);
    }
  }

  async function handleDeleteMatch(id: number) {
    if (!confirm('¿Eliminar este partido y todas sus estadísticas?')) return;
    const res = await fetch(`/api/admin/matches?id=${id}`, {
      method: 'DELETE',
    });
    if (res.status === 401) {
      handleSessionExpired();
      return;
    }
    if (res.ok) {
      await loadData();
    }
  }

  function resetPlayerForm() {
    setEditingPlayerId(null);
    setPName('');
    setPNickname('');
    setPNumber('');
    setPPosition('Mediocampista');
    setPActive(true);
  }

  function startEditPlayer(p: PlayerWithStats) {
    setEditingPlayerId(p.id);
    setPName(p.name);
    setPNickname(p.nickname ?? '');
    setPNumber(p.number !== null ? String(p.number) : '');
    setPPosition(p.position ?? 'Mediocampista');
    setPActive(p.is_active);
  }

  async function handleSavePlayer(e: React.FormEvent) {
    e.preventDefault();
    if (!pName.trim()) return;
    setSavingPlayer(true);
    try {
      const payload = {
        id: editingPlayerId ?? undefined,
        name: pName.trim(),
        nickname: pNickname.trim() || null,
        number: pNumber !== '' ? Number(pNumber) : null,
        position: pPosition,
        is_active: pActive,
      };
      const res = await fetch('/api/admin/players', {
        method: editingPlayerId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.status === 401) {
        handleSessionExpired();
        return;
      }
      if (res.ok) {
        resetPlayerForm();
        await loadData();
      }
    } finally {
      setSavingPlayer(false);
    }
  }

  async function handleDeletePlayer(id: number) {
    if (!confirm('¿Eliminar este jugador? Se borrarán sus estadísticas.'))
      return;
    const res = await fetch(`/api/admin/players?id=${id}`, {
      method: 'DELETE',
    });
    if (res.status === 401) {
      handleSessionExpired();
      return;
    }
    if (res.ok) {
      await loadData();
    }
  }

  if (!authenticated) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-3xl border border-slate-800 bg-slate-900/70 backdrop-blur-md p-8 text-center space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
            <Shield className="h-7 w-7" />
          </div>
          <div>
            <h1 className="font-display text-3xl font-extrabold uppercase text-white">
              Panel Admin
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Ingresá el PIN del equipo para gestionar partidos y jugadores.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="password"
              inputMode="numeric"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="PIN de acceso"
              className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-4 py-3 text-center font-display text-2xl tracking-widest text-white focus:border-emerald-500 focus:outline-none"
              autoFocus
            />
            {sessionNotice && !authError && (
              <p className="text-xs font-medium text-amber-300">
                {sessionNotice}
              </p>
            )}
            {authError && (
              <p className="text-xs font-medium text-rose-400">{authError}</p>
            )}
            <button
              type="submit"
              disabled={authLoading || !pin}
              className="w-full rounded-xl bg-emerald-500 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 transition-colors"
            >
              {authLoading ? 'Verificando...' : 'Ingresar'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-6">
      {/* Header Admin */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-emerald-400">
            <Shield className="h-4 w-4" /> Administración
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-white mt-0.5">
            Gestión del Equipo
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            title="La sesión de admin se cierra sola 1 hora después de ingresar"
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
              minutesLeft <= 5
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                : 'border-slate-800 bg-slate-900/70 text-slate-400'
            }`}
          >
            <Clock className="h-4 w-4" />
            Sesión: {minutesLeft} min
          </span>
          <a
            href="/api/admin/export-csv"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/70 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <Download className="h-4 w-4 text-emerald-400" />
            Exportar CSV
          </a>
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Salir
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-3 gap-2 sm:flex">
        <button
          onClick={() => setTab('matches')}
          className={`inline-flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 rounded-xl px-2 sm:px-4 py-2 text-xs sm:text-sm font-semibold transition-colors ${
            tab === 'matches'
              ? 'bg-emerald-500 text-slate-950'
              : 'bg-slate-900/70 text-slate-300 border border-slate-800 hover:bg-slate-800'
          }`}
        >
          <Calendar className="h-4 w-4" />
          Partidos ({matches.length})
        </button>
        <button
          onClick={() => setTab('players')}
          className={`inline-flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 rounded-xl px-2 sm:px-4 py-2 text-xs sm:text-sm font-semibold transition-colors ${
            tab === 'players'
              ? 'bg-emerald-500 text-slate-950'
              : 'bg-slate-900/70 text-slate-300 border border-slate-800 hover:bg-slate-800'
          }`}
        >
          <Users className="h-4 w-4" />
          Jugadores ({players.length})
        </button>
        <button
          onClick={() => setTab('gala')}
          className={`inline-flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 rounded-xl px-2 sm:px-4 py-2 text-xs sm:text-sm font-semibold transition-colors ${
            tab === 'gala'
              ? 'bg-amber-400 text-slate-950'
              : 'bg-slate-900/70 text-slate-300 border border-slate-800 hover:bg-slate-800'
          }`}
        >
          <Tv className="h-4 w-4" />
          <span className="sm:hidden">Gala</span>
          <span className="hidden sm:inline">Gala en Vivo</span>
        </button>
      </div>

      {loadingData && (
        <div className="text-xs text-slate-400">Actualizando datos...</div>
      )}

      {/* TAB PARTIDOS */}
      {tab === 'matches' && (
        <div className="space-y-5">
          {!showMatchForm ? (
            <>
              <div className="flex justify-end">
                <button
                  onClick={openNewMatchForm}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  Cargar Partido
                </button>
              </div>

              <div className="space-y-3">
                {matches.map((m) => (
                  <div
                    key={m.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
                  >
                    <div>
                      <div className="text-xs text-slate-400">
                        {m.match_date.slice(0, 10)}
                      </div>
                      <div className="text-lg font-bold text-white">
                        Zócalo FC {m.goals_for} - {m.goals_against} {m.opponent}
                      </div>
                      {m.notes && (
                        <p className="text-xs text-slate-400 mt-0.5">
                          {m.notes}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openEditMatchForm(m)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                      >
                        <Pencil className="h-3.5 w-3.5" /> Editar
                      </button>
                      <button
                        onClick={() => handleDeleteMatch(m.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Eliminar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <form
              onSubmit={handleSaveMatch}
              className="rounded-3xl border border-slate-800 bg-slate-900/80 p-5 sm:p-7 space-y-6"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <h2 className="font-display text-2xl font-bold uppercase text-white">
                  {editingMatchId
                    ? 'Editar Partido'
                    : 'Carga Rápida de Partido'}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowMatchForm(false)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Fecha
                  </label>
                  <input
                    type="date"
                    value={matchDate}
                    onChange={(e) => setMatchDate(e.target.value)}
                    required
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Rival
                  </label>
                  <input
                    type="text"
                    value={opponent}
                    onChange={(e) => setOpponent(e.target.value)}
                    placeholder="Ej: Deportivo Birra"
                    required
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-emerald-400 mb-1">
                    Goles Zócalo FC
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      value={goalsFor}
                      onChange={(e) => {
                        setAutoSyncGoals(false);
                        setGoalsFor(Math.max(0, Number(e.target.value)));
                      }}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-display text-xl font-bold text-emerald-400"
                    />
                    {!autoSyncGoals && (
                      <button
                        type="button"
                        title="Sincronizar con suma de goles de jugadores"
                        onClick={() => {
                          setAutoSyncGoals(true);
                          setGoalsFor(playerGoalsSum);
                        }}
                        className="shrink-0 rounded-xl border border-emerald-500/40 bg-emerald-500/15 p-2.5 text-emerald-400 hover:bg-emerald-500/25"
                      >
                        <RefreshCw className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1 block">
                    {autoSyncGoals
                      ? 'Sincronizado con goles individuales'
                      : `Manual (suma jugadores: ${playerGoalsSum})`}
                  </span>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-rose-400 mb-1">
                    Goles Rival
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={goalsAgainst}
                    onChange={(e) =>
                      setGoalsAgainst(Math.max(0, Number(e.target.value)))
                    }
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-display text-xl font-bold text-rose-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1">
                  Notas del partido (opcional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Resumen, figura, anécdota..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                />
              </div>

              {/* Planilla móvil de jugadores */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Planilla de Jugadores
                </h3>
                <div className="space-y-2">
                  {statsDraft.map((s) => (
                    <div
                      key={s.player_id}
                      className={`flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-2xl border p-3.5 transition-colors ${
                        s.played
                          ? 'border-emerald-500/30 bg-slate-950/70'
                          : 'border-slate-800/80 bg-slate-950/30 opacity-75'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          updatePlayerStat(s.player_id, 'played', !s.played)
                        }
                        className="flex items-center gap-3 text-left"
                      >
                        <div
                          className={`flex h-7 w-7 items-center justify-center rounded-lg border ${
                            s.played
                              ? 'border-emerald-500 bg-emerald-500 text-slate-950'
                              : 'border-slate-700 bg-slate-900 text-transparent'
                          }`}
                        >
                          <Check className="h-4 w-4" />
                        </div>
                        <span className="font-display text-lg font-bold text-slate-400 w-7">
                          #{s.number ?? '--'}
                        </span>
                        <span className="font-semibold text-white">
                          {s.name}
                        </span>
                      </button>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {(
                          [
                            {
                              key: 'goals',
                              label: 'Goles',
                              color: 'text-emerald-400',
                            },
                            {
                              key: 'assists',
                              label: 'Asist',
                              color: 'text-cyan-400',
                            },
                            {
                              key: 'yellow_cards',
                              label: 'TA',
                              color: 'text-amber-400',
                            },
                            {
                              key: 'red_cards',
                              label: 'TR',
                              color: 'text-rose-400',
                            },
                          ] as const
                        ).map(({ key, label, color }) => (
                          <div
                            key={key}
                            className="flex items-center justify-between gap-1 rounded-xl border border-slate-800 bg-slate-900 px-2 py-1"
                          >
                            <span className={`text-[11px] font-bold ${color}`}>
                              {label}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  updatePlayerStat(s.player_id, key, -1)
                                }
                                className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 active:scale-95 font-bold"
                              >
                                -
                              </button>
                              <span className="font-display text-lg font-bold text-white w-5 text-center">
                                {s[key]}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updatePlayerStat(s.player_id, key, 1)
                                }
                                className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 active:scale-95 font-bold"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowMatchForm(false)}
                  className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingMatch}
                  className="rounded-xl bg-emerald-500 px-6 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                >
                  {savingMatch ? 'Guardando...' : 'Guardar Partido'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* TAB JUGADORES */}
      {tab === 'players' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleSavePlayer}
            className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-4 h-fit"
          >
            <h2 className="font-display text-xl font-bold uppercase text-white">
              {editingPlayerId ? 'Editar Jugador' : 'Nuevo Jugador'}
            </h2>
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Nombre *
              </label>
              <input
                type="text"
                value={pName}
                onChange={(e) => setPName(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Apodo
                </label>
                <input
                  type="text"
                  value={pNickname}
                  onChange={(e) => setPNickname(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Dorsal
                </label>
                <input
                  type="number"
                  value={pNumber}
                  onChange={(e) => setPNumber(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Posición
              </label>
              <select
                value={pPosition}
                onChange={(e) => setPPosition(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              >
                <option value="Arquero">Arquero</option>
                <option value="Defensor">Defensor</option>
                <option value="Mediocampista">Mediocampista</option>
                <option value="Delantero">Delantero</option>
              </select>
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-300">
              <input
                type="checkbox"
                checked={pActive}
                onChange={(e) => setPActive(e.target.checked)}
                className="rounded border-slate-700"
              />
              Jugador activo
            </label>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={savingPlayer}
                className="flex-1 rounded-xl bg-emerald-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
              >
                {savingPlayer
                  ? 'Guardando...'
                  : editingPlayerId
                    ? 'Actualizar'
                    : 'Agregar'}
              </button>
              {editingPlayerId && (
                <button
                  type="button"
                  onClick={resetPlayerForm}
                  className="rounded-xl border border-slate-700 px-3 py-2.5 text-sm text-slate-300"
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-2 space-y-2.5">
            {players.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  <span className="font-display text-2xl font-bold text-slate-500 w-8">
                    #{p.number ?? '--'}
                  </span>
                  <div>
                    <div className="font-semibold text-white">
                      {p.name}{' '}
                      {!p.is_active && (
                        <span className="ml-1 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
                          Inactivo
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400">
                      {p.position} • {p.matches_played} PJ • {p.goals} G •{' '}
                      {p.assists} A
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => startEditPlayer(p)}
                    className="rounded-lg border border-slate-700 bg-slate-800 p-2 text-slate-300 hover:text-white"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => handleDeletePlayer(p.id)}
                    className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2 text-rose-300 hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB GALA */}
      {tab === 'gala' && (
        <GalaControlPanel onUnauthorized={handleSessionExpired} />
      )}
    </div>
  );
}
