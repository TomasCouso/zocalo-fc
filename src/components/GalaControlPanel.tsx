'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Tv,
  Play,
  RotateCcw,
  Plus,
  Users,
  Vote,
  Trash2,
  UserX,
  Eye,
  SkipForward,
  Flag,
  Check,
} from 'lucide-react';
import {
  CATEGORY_INFO,
  FIRST_CATEGORY,
  GALA_CATEGORIES,
  nextCategory,
  type GalaCategory,
  type GalaStatus,
} from '@/lib/gala';

interface GalaSession {
  id: number;
  code: string;
  title: string;
  status: GalaStatus;
  current_category: GalaCategory;
}

interface Participant {
  id: number;
  display_name: string;
}

const STATUS_LABEL: Record<GalaStatus, string> = {
  LOBBY: 'Sala de espera',
  VOTING: 'Votación abierta',
  RESULTS: 'Resultados en pantalla',
  FINISHED: 'Gala terminada',
};

export function GalaControlPanel({
  onUnauthorized,
}: {
  onUnauthorized?: () => void;
}) {
  const [session, setSession] = useState<GalaSession | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [voteCount, setVoteCount] = useState(0);
  const [title, setTitle] = useState('Gala Anual Zócalo FC 2026');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchState = useCallback(async () => {
    try {
      const res = await fetch('/api/gala/state', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      setSession(data.session ?? null);
      setParticipants(data.participants ?? []);
      setVoteCount(data.voteCount ?? 0);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchState();
    const id = setInterval(fetchState, 2500);
    return () => clearInterval(id);
  }, [fetchState]);

  async function adminAction(payload: Record<string, unknown>) {
    setBusy(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/admin/gala', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.status === 401) {
        onUnauthorized?.();
        return false;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setErrorMsg(data.error || 'No se pudo completar la acción');
        return false;
      }
      await fetchState();
      return true;
    } catch {
      setErrorMsg('Error de conexión');
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function createSession(e: React.FormEvent) {
    e.preventDefault();
    if (
      session &&
      session.status !== 'FINISHED' &&
      !confirm(
        'Ya hay una gala en curso. ¿Crear una nueva igual? La pantalla y los celulares pasan a la nueva.',
      )
    ) {
      return;
    }
    await adminAction({ action: 'create', title });
  }

  function updateSession(
    updates: Partial<Pick<GalaSession, 'status' | 'current_category'>>,
  ) {
    if (!session) return;
    return adminAction({
      action: 'update',
      session_id: session.id,
      ...updates,
    });
  }

  function jumpToCategory(category: GalaCategory) {
    if (!session || category === session.current_category) return;
    if (
      !confirm(
        `¿Saltar a "${CATEGORY_INFO[category].short}" y abrir su votación ahora?`,
      )
    ) {
      return;
    }
    updateSession({ current_category: category, status: 'VOTING' });
  }

  function kickParticipant(p: Participant) {
    if (!session) return;
    if (
      !confirm(
        `¿Sacar a "${p.display_name}" de la sala? Sus votos se borran y no podrá volver a entrar desde ese celular.`,
      )
    ) {
      return;
    }
    adminAction({
      action: 'kick_participant',
      session_id: session.id,
      participant_id: p.id,
    });
  }

  function resetCurrentCategory() {
    if (!session) return;
    const label = CATEGORY_INFO[session.current_category]?.short;
    if (
      !confirm(
        `¿Borrar todos los votos de ${label} y volver a abrir su votación?`,
      )
    ) {
      return;
    }
    adminAction({
      action: 'reset_category',
      session_id: session.id,
      category: session.current_category,
    }).then((ok) => {
      if (ok) updateSession({ status: 'VOTING' });
    });
  }

  function resetGala() {
    if (!session) return;
    if (
      !confirm(
        `¿Reiniciar toda la gala? Se borrarán los participantes y todos los votos, y volverá a la sala de espera en ${CATEGORY_INFO[FIRST_CATEGORY].short}.`,
      )
    ) {
      return;
    }
    adminAction({ action: 'reset_gala', session_id: session.id });
  }

  function deleteSession() {
    if (!session) return;
    if (
      !confirm(
        `¿Eliminar por completo la sesión "${session.title}"? Esta acción no se puede deshacer.`,
      )
    ) {
      return;
    }
    adminAction({ action: 'delete_session', session_id: session.id });
  }

  const currentIdx = session
    ? GALA_CATEGORIES.indexOf(session.current_category)
    : -1;
  const currentInfo = session ? CATEGORY_INFO[session.current_category] : null;
  const upcoming = session ? nextCategory(session.current_category) : null;
  const participantCount = participants.length;
  const votePct = Math.min(
    100,
    (voteCount / Math.max(participantCount, 1)) * 100,
  );

  return (
    <div className="space-y-6">
      {/* Crear nueva sesión */}
      <form
        onSubmit={createSession}
        className="flex flex-col sm:flex-row gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5"
      >
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Título de la Gala"
          maxLength={100}
          className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white"
        />
        <div className="grid grid-cols-2 gap-3 sm:flex">
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
          >
            <Plus className="h-4 w-4 shrink-0" />
            Nueva Gala
          </button>
          <a
            href="/proyectar"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/15 px-4 py-2.5 text-sm font-bold text-amber-300 hover:bg-amber-500/25"
          >
            <Tv className="h-4 w-4 shrink-0" />
            Pantalla
          </a>
        </div>
      </form>

      {errorMsg && (
        <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-sm text-rose-300">
          {errorMsg}
        </p>
      )}

      {session && currentInfo && (
        <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-4 sm:p-6 space-y-6">
          {/* Encabezado */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div className="min-w-0">
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                {session.code} • {STATUS_LABEL[session.status]}
              </span>
              <h2 className="font-display text-2xl font-extrabold uppercase text-white break-words">
                {session.title}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              <span className="inline-flex items-center gap-1.5 text-slate-300">
                <Users className="h-4 w-4 text-emerald-400" />
                {participantCount} en la sala
              </span>
              {session.status !== 'LOBBY' && session.status !== 'FINISHED' && (
                <span className="inline-flex items-center gap-1.5 text-slate-300">
                  <Vote className="h-4 w-4 text-amber-400" />
                  {voteCount} votos en {currentInfo.short}
                </span>
              )}
            </div>
          </div>

          {/* Orden de categorías */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Orden de la gala
            </label>
            <ol className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {GALA_CATEGORIES.map((cat, idx) => {
                const isCurrent =
                  idx === currentIdx && session.status !== 'LOBBY';
                const isDone =
                  session.status === 'FINISHED' ||
                  idx < currentIdx ||
                  (idx === currentIdx && session.status === 'RESULTS');
                return (
                  <li key={cat}>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => jumpToCategory(cat)}
                      title="Saltar a esta categoría"
                      className={`flex w-full items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm font-bold transition-colors ${
                        isCurrent && !isDone
                          ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                          : isDone
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                            : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:bg-slate-800'
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs ${
                          isDone
                            ? 'bg-emerald-500 text-slate-950'
                            : isCurrent
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {isDone ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                      </span>
                      <span className="truncate">
                        {CATEGORY_INFO[cat].short}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Acción principal según el estado */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4 sm:p-5 space-y-4">
            {session.status === 'LOBBY' && (
              <>
                <p className="text-sm text-slate-300">
                  Esperá a que estén todos en la sala. Si se metió alguien que
                  no corresponde, sacalo de la lista de abajo.
                </p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    updateSession({
                      status: 'VOTING',
                      current_category: FIRST_CATEGORY,
                    })
                  }
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3.5 text-base font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                >
                  <Play className="h-5 w-5" />
                  Arrancar votación: {CATEGORY_INFO[FIRST_CATEGORY].short}
                </button>
              </>
            )}

            {session.status === 'VOTING' && (
              <>
                <div className="space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold text-white">
                      Votando: {currentInfo.label}
                    </span>
                    <span className="font-display text-2xl font-extrabold text-emerald-400">
                      {voteCount} / {participantCount}
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-slate-900 border border-slate-800">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all"
                      style={{ width: `${votePct}%` }}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => updateSession({ status: 'RESULTS' })}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3.5 text-base font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-50"
                >
                  <Eye className="h-5 w-5" />
                  Cerrar votación y revelar
                </button>
                <p className="text-xs text-slate-500">
                  La pantalla hace la cuenta 3… 2… 1… y muestra los resultados.
                </p>
              </>
            )}

            {session.status === 'RESULTS' &&
              (upcoming ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    updateSession({
                      status: 'VOTING',
                      current_category: upcoming,
                    })
                  }
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3.5 text-base font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                >
                  <SkipForward className="h-5 w-5" />
                  Siguiente: {CATEGORY_INFO[upcoming].short}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => updateSession({ status: 'FINISHED' })}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3.5 text-base font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-50"
                >
                  <Flag className="h-5 w-5" />
                  Terminar gala y mostrar ganadores
                </button>
              ))}

            {session.status === 'FINISHED' && (
              <p className="text-sm text-slate-300">
                La gala terminó. La pantalla muestra el resumen con los
                ganadores de cada categoría.
              </p>
            )}
          </div>

          {/* Participantes */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              En la sala ({participantCount})
            </label>
            {participants.length === 0 ? (
              <p className="text-sm text-slate-500">Todavía no entró nadie.</p>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {participants.map((p) => (
                  <li
                    key={p.id}
                    className="inline-flex max-w-full items-center gap-1 rounded-xl border border-slate-700 bg-slate-950/60 py-1 pl-3 pr-1 text-sm text-slate-200"
                  >
                    <span className="truncate">{p.display_name}</span>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => kickParticipant(p)}
                      title={`Sacar a ${p.display_name}`}
                      aria-label={`Sacar a ${p.display_name}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300 disabled:opacity-50"
                    >
                      <UserX className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Zona de reinicio */}
          <div className="flex flex-wrap gap-2 border-t border-slate-800 pt-4 sm:justify-end">
            {session.status !== 'LOBBY' && session.status !== 'FINISHED' && (
              <button
                type="button"
                disabled={busy}
                onClick={resetCurrentCategory}
                className="inline-flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/20"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Repetir votación de {currentInfo.short}
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={resetGala}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reiniciar gala completa
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={deleteSession}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/20 px-4 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/30"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Eliminar gala
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
