export type Position = 'Arquero' | 'Defensor' | 'Mediocampista' | 'Delantero';

export interface Player {
  id: number;
  name: string;
  nickname: string | null;
  number: number | null;
  position: Position | string | null;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
}

export interface PlayerWithStats extends Player {
  matches_played: number;
  goals: number;
  assists: number;
  yellow_cards: number;
  red_cards: number;
}

export interface Match {
  id: number;
  match_date: string;
  opponent: string;
  goals_for: number;
  goals_against: number;
  notes: string | null;
  created_at: string;
}

export interface MatchPlayerStat {
  id: number;
  match_id: number;
  player_id: number;
  player_name: string;
  player_nickname: string | null;
  player_number: number | null;
  player_position: string | null;
  played: boolean;
  goals: number;
  assists: number;
  yellow_cards: number;
  red_cards: number;
}

export interface MatchWithStats extends Match {
  stats: MatchPlayerStat[];
}

export interface PlayerMatchLog {
  match_id: number;
  match_date: string;
  opponent: string;
  goals_for: number;
  goals_against: number;
  played: boolean;
  goals: number;
  assists: number;
  yellow_cards: number;
  red_cards: number;
}
