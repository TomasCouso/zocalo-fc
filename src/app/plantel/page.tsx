import { Users } from 'lucide-react';
import { getPlayersWithStats } from '@/lib/queries';
import { PlayerCard } from '@/components/PlayerCard';

export const instant = false;

export default async function PlantelPage() {
  const players = await getPlayersWithStats(true);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 border-b border-slate-800/80 pb-5">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-emerald-400">
            <Users className="h-4 w-4" />
            Plantel Oficial
          </div>
          <h1 className="font-display text-4xl font-extrabold uppercase tracking-tight text-white mt-1">
            Jugadores ({players.length})
          </h1>
        </div>
        <p className="text-sm text-slate-400">
          Tocá cualquier tarjeta para ver el perfil completo y partido a partido.
        </p>
      </div>

      {players.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-10 text-center text-slate-400">
          No hay jugadores activos cargados todavía.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {players.map((player, idx) => (
            <PlayerCard key={player.id} player={player} index={idx} />
          ))}
        </div>
      )}
    </div>
  );
}
