// Configuración compartida de la Gala (cliente y servidor).

export const GALA_CATEGORIES = [
  'BIDON',
  'REVELACION',
  'MVP',
  'PENALES',
  'CAPITAN',
] as const;

export type GalaCategory = (typeof GALA_CATEGORIES)[number];

export const GALA_STATUSES = [
  'LOBBY',
  'VOTING',
  'RESULTS',
  'FINISHED',
] as const;
export type GalaStatus = (typeof GALA_STATUSES)[number];

export const FIRST_CATEGORY: GalaCategory = GALA_CATEGORIES[0];

export const CATEGORY_INFO: Record<
  GalaCategory,
  { short: string; label: string; subtitle: string }
> = {
  BIDON: {
    short: 'Bidón',
    label: 'Premio Bidón',
    subtitle: 'El que más se merece el bidón de agua',
  },
  REVELACION: {
    short: 'Revelación',
    label: 'Jugador Revelación',
    subtitle: 'La gran sorpresa de la temporada',
  },
  MVP: {
    short: 'MVP',
    label: 'MVP de la Temporada',
    subtitle: 'El jugador más valioso del año',
  },
  PENALES: {
    short: 'Top 5 Penales',
    label: 'Top 5 Pateadores de Penales',
    subtitle: 'Los 5 elegidos para definir una final (5-4-3-2-1 pts)',
  },
  CAPITAN: {
    short: 'Capitán',
    label: 'Capitán del Equipo',
    subtitle: 'El que lleva la cinta la próxima temporada',
  },
};

export function isGalaCategory(value: unknown): value is GalaCategory {
  return (
    typeof value === 'string' &&
    (GALA_CATEGORIES as readonly string[]).includes(value)
  );
}

export function isGalaStatus(value: unknown): value is GalaStatus {
  return (
    typeof value === 'string' &&
    (GALA_STATUSES as readonly string[]).includes(value)
  );
}

export function nextCategory(current: string): GalaCategory | null {
  const idx = (GALA_CATEGORIES as readonly string[]).indexOf(current);
  if (idx === -1) return FIRST_CATEGORY;
  return GALA_CATEGORIES[idx + 1] ?? null;
}

export interface GalaResultRow {
  player_id: number;
  name: string;
  nickname: string | null;
  number: number | null;
  position: string | null;
  total_points: number;
  vote_count: number;
}

/** Token anónimo del votante: un UUID generado en el celular. */
export function isVoterToken(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      value,
    )
  );
}
