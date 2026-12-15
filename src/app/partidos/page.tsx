import { Calendar } from 'lucide-react';
import { getMatchesWithStats } from '@/lib/queries';

export const instant = false;

export default async function PartidosPage() {
  const matches = await getMatchesWithStats();

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 space-y-6">
      <div className="border-b border-slate-800/80 pb-5">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-emerald-400">
          <Calendar className="h-4 w-4" />
          Temporada 2026
        </div>
        <h1 className="font-display text-4xl font-extrabold uppercase tracking-tight text-white mt-1">
          Historial de Partidos ({matches.length})
        </h1>
      </div>

      {matches.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-10 text-center text-slate-400">
          Todavía no hay partidos cargados.
        </div>
      ) : (
        <div className="space-y-4">
          {matches.map((match) => {
            const isWin = match.goals_for > match.goals_against;
            const isDraw = match.goals_for === match.goals_against;
            const badgeStyle = isWin
              ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
              : isDraw
                ? 'bg-slate-700/40 text-slate-300 border-slate-600'
                : 'bg-rose-500/15 text-rose-400 border-rose-500/30';
            const badgeLabel = isWin ? 'Victoria' : isDraw ? 'Empate' : 'Derrota';

            const scorers = match.stats.filter((s) => s.goals > 0);
            const assisters = match.stats.filter((s) => s.assists > 0);
            const carded = match.stats.filter(
              (s) => s.yellow_cards > 0 || s.red_cards > 0
            );

            return (
              <article
                key={match.id}
                className="rounded-2xl border border-slate-800 bg-slate-900/70 backdrop-blur-md p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${badgeStyle}`}
                      >
                        {badgeLabel}
                      </span>
                      <span className="text-xs text-slate-400">
                        {match.match_date}
                      </span>
                    </div>
                    <h2 className="text-xl font-bold text-white mt-1.5">
                      Zócalo FC vs {match.opponent}
                    </h2>
                    {match.notes && (
                      <p className="text-sm text-slate-400 mt-1">{match.notes}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 self-start sm:self-center rounded-2xl border border-slate-800 bg-slate-950/70 px-5 py-3">
                    <span className="font-display text-4xl font-extrabold text-emerald-400">
                      {match.goals_for}
                    </span>
                    <span className="font-display text-2xl text-slate-600">-</span>
                    <span className="font-display text-4xl font-extrabold text-slate-200">
                      {match.goals_against}
                    </span>
                  </div>
                </div>

                {/* Resumen de incidencias */}
                <div className="grid gap-3 border-t border-slate-800/80 pt-4 sm:grid-cols-3 text-xs">
                  <div>
                    <span className="font-semibold uppercase tracking-wider text-emerald-400 block mb-1">
                      Goles
                    </span>
                    {scorers.length === 0 ? (
                      <span className="text-slate-500">Sin goles</span>
                    ) : (
                      <ul className="space-y-0.5 text-slate-300">
                        {scorers.map((s) => (
                          <li key={s.id}>
                            {s.player_name}{' '}
                            {s.goals > 1 && (
                              <span className="text-emerald-400 font-semibold">
                                (x{s.goals})
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div>
                    <span className="font-semibold uppercase tracking-wider text-cyan-400 block mb-1">
                      Asistencias
                    </span>
                    {assisters.length === 0 ? (
                      <span className="text-slate-500">Sin asistencias</span>
                    ) : (
                      <ul className="space-y-0.5 text-slate-300">
                        {assisters.map((s) => (
                          <li key={s.id}>
                            {s.player_name}{' '}
                            {s.assists > 1 && (
                              <span className="text-cyan-400 font-semibold">
                                (x{s.assists})
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div>
                    <span className="font-semibold uppercase tracking-wider text-amber-400 block mb-1">
                      Tarjetas
                    </span>
                    {carded.length === 0 ? (
                      <span className="text-slate-500">Sin tarjetas</span>
                    ) : (
                      <ul className="space-y-0.5 text-slate-300">
                        {carded.map((s) => (
                          <li key={s.id}>
                            {s.player_name}{' '}
                            {s.yellow_cards > 0 && (
                              <span className="text-amber-400 font-semibold">
                                🟨{s.yellow_cards > 1 ? `x${s.yellow_cards}` : ''}
                              </span>
                            )}{' '}
                            {s.red_cards > 0 && (
                              <span className="text-rose-400 font-semibold">
                                🟥{s.red_cards > 1 ? `x${s.red_cards}` : ''}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
