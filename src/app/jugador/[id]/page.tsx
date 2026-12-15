import { notFound } from 'next/navigation';
import { getPlayerByIdWithStats } from '@/lib/queries';
import { PlayerProfileView } from '@/components/PlayerProfileView';

export const instant = false;

export default async function PlayerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const playerId = Number(id);
  if (!Number.isInteger(playerId) || playerId <= 0) {
    notFound();
  }

  const { player, matches } = await getPlayerByIdWithStats(playerId);
  if (!player) {
    notFound();
  }

  return <PlayerProfileView player={player} matches={matches} />;
}
