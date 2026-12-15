'use client';

import { useCallback, useEffect, useState } from 'react';
import { Tv, Play, RotateCcw, Plus, Users, Vote, Trash2 } from 'lucide-react';

interface GalaSession {
  id: number;
  code: string;
  title: string;
  status: 'LOBBY' | 'VOTING' | 'RESULTS' | 'FINISHED';
  current_category: 'MVP' | 'BIDON' | 'REVELACION' | 'PENALES';
}

const STATUSES = ['LOBBY', 'VOTING', 'RESULTS', 'FINISHED'] as const;
const CATEGORIES = [
  { id: 'MVP', label: 'MVP' },
  { id: 'BIDON', label: 'Bidón' },
  { id: 'REVELACION', label: 'Revelación' },
  { id: 'PENALES', label: 'Top 5 Penales' },
] as const;

export function GalaControlPanel() {
  const [session, setSession] = useState<GalaSession | null>(null);
  const [participantCount, setParticipantCount] = useState(0);
  const [voteCount, setVoteCount] = useState(0);
  const [title, setTitle] = useState('Gala Anual Zócalo FC 2026');
  const [busy, setBusy] = useState(false);

  const fetchState = useCallback(async () => {
    try {
      const res = await fetch('/api/gala/state', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      setSession(data.session ?? null);
      setParticipantCount(data.participantCount ?? 0);
      setVoteCount(data.voteCount ?? 0);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchState();
    const id = setInterval(fetchState, 3000);
    async function resetGala() {
    if (!session) return;
    if (
      !confirm(
        '¿Reiniciar toda la gala? Se borrarán los participantes y todos los votos, y volverá al LOBBY en MVP.'
      )
    ) {
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/admin/gala', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reset_gala',
          session_id: session.id,
        }),
      });
      if (res.ok) await fetchState();
    } finally {
      setBusy(false);
    }
  }

  async function deleteSession() {
    if (!session) return;
    if (
      !confirm(
        `¿Eliminar por completo la sesión "${session.title}"? Esta acción no se puede deshacer.`
      )
    ) {
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/admin/gala', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'delete_session',
          session_id: session.id,
        }),
      });
      if (res.ok) await fetchState();
    } finally {
      setBusy(false);
    }
  }

  return () => clearInterval(id);
  }, [fetchState]);

  async function createSession(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch('/api/admin/gala', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create', title }),
      });
      if (res.ok) await fetchState();
    } finally {
      setBusy(false);
    }
  }

  async function updateSession(
    updates: Partial<Pick<GalaSession, 'status' | 'current_category'>>
  ) {
    if (!session) return;
    setBusy(true);
    try {
      const res = await fetch('/api/admin/gala', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update',
          session_id: session.id,
          ...updates,
        }),
      });
      if (res.ok) await fetchState();
    } finally {
      setBusy(false);
    }
  }

  async function resetCurrentCategory() {
    if (!session) return;
    if (
      !confirm(
        `¿Reiniciar todos los votos de la categoría ${session.current_category}?`
      )
    ) {
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/admin/gala', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reset_category',
          session_id: session.id,
          category: session.current_category,
        }),
      });
      if (res.ok) await fetchState();
    } finally {
      setBusy(false);
    }
  }

  async function resetGala() {
    if (!session) return;
    if (
      !confirm(
        '¿Reiniciar toda la gala? Se borrarán los participantes y todos los votos, y volverá al LOBBY en MVP.'
      )
    ) {
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/admin/gala', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reset_gala',
          session_id: session.id,
        }),
      });
      if (res.ok) await fetchState();
    } finally {
      setBusy(false);
    }
  }

  async function deleteSession() {
    if (!session) return;
    if (
      !confirm(
        `¿Eliminar por completo la sesión "${session.title}"? Esta acción no se puede deshacer.`
      )
    ) {
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/admin/gala', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'delete_session',
          session_id: session.id,
        }),
      });
      if (res.ok) await fetchState();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Crear nueva sesión */}
      <form
        onSubmit={createSession}
        className="flex flex-col sm:flex-row gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
      >
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Título de la Gala"
          className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white"
        />
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Nueva Sesión de Gala
        </button>
        <a
          href="/proyectar"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/15 px-4 py-2.5 text-sm font-bold text-amber-300 hover:bg-amber-500/25"
        >
          <Tv className="h-4 w-4" />
          Abrir /proyectar
        </a>
      </form>

      {session && (
        <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                Sesión Activa • {session.code}
              </span>
              <h2 className="font-display text-2xl font-extrabold uppercase text-white">
                {session.title}
              </h2>
            </div>
            <div className="flex items-center gap-4 text-sm">
              <span className="inline-flex items-center gap-1.5 text-slate-300">
                <Users className="h-4 w-4 text-emerald-400" />
                {participantCount} conectados
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-300">
                <Vote className="h-4 w-4 text-amber-400" />
                {voteCount} votos en {session.current_category}
              </span>
            </div>
          </div>

          {/* Categoría */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Categoría Actual
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  disabled={busy}
                  onClick={() => updateSession({ current_category: c.id })}
                  className={`rounded-xl border px-4 py-3 text-sm font-bold transition-colors ${
                    session.current_category === c.id
                      ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                      : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* Estado */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Estado de la Ronda
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {STATUSES.map((st) => (
                <button
                  key={st}
                  type="button"
                  disabled={busy}
                  onClick={() => updateSession({ status: st })}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-4 py-3 text-sm font-bold transition-colors ${
                    session.status === st
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                      : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <Play className="h-3.5 w-3.5" />
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={busy}
              onClick={resetCurrentCategory}
              className="inline-flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/20"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reiniciar votos de {session.current_category}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={resetGala}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reiniciar Gala Completa
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={deleteSession}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/20 px-4 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/30"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Eliminar Gala
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
