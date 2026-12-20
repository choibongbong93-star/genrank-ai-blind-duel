// Shapes returned by our /api proxy (or by the static weekly snapshot in public/data/fallback).

export type Mode = 'live' | 'cache' | 'snapshot';

export interface Surface {
  id: string;
  name: string;
  model: string;
  weight: number | null;
  color?: string;
}

export interface Meta {
  mode: Mode;
  has_live_api?: boolean;
  language: string;
  week_start: string;
  week_label: string;
  edition: string;
  previous_week: string | null;
  methodology_version: string | null;
  generated_at: string;
  source: string;
  source_url: string;
  surfaces: Surface[];
  notice?: string | null;
  cache_state?: string;
  error_code?: string;
  stats?: { categories_covered?: number; coverage_note?: string };
}

export interface CategoryRow {
  key: string;
  name: string;
  emoji: string;
  parent: string;
  questions: number | null;
  brands: number | null;
  source_url: string;
}

export interface CategoriesResponse {
  meta: Meta;
  categories: CategoryRow[];
}

export interface Ranking {
  rank: number;
  id?: string | null;
  slug?: string | null;
  name: string;
  score: number | null;
  previous_rank: number | null;
  change: number | null;
}

export interface HistoryEntity {
  name: string;
  current_rank: number | null;
  points: { week_start: string; rank: number | null }[];
}

export interface History {
  weeks: string[];
  entities: HistoryEntity[];
}

export interface MatrixCell {
  surface_id: string;
  mentions: number;
  trials: number;
}

export interface MatrixRow {
  rank: number;
  name: string;
  cells: MatrixCell[];
}

export interface Matrix {
  surfaces: Surface[];
  trials: number | null;
  window: { from_week: string; to_week: string } | null;
  rows: MatrixRow[];
}

export interface CitationDomain {
  rank: number;
  domain: string;
  type: string;
  type_label: string;
  responses: number;
  move?: string;
}

export interface CitationType {
  type: string;
  label: string;
  count: number;
  share: number;
}

export interface Citations {
  week_start: string | null;
  types_partial?: boolean;
  domains: CitationDomain[];
  types: CitationType[];
}

export interface EntityConsensus {
  name: string;
  rank: number;
  score: number | null;
  consensus: number;
  consensus_pct: number;
  mean_rate: number;
  min_rate: number;
  max_rate: number;
  spread: number;
  rates: { surface_id: string; rate: number; mentions: number; trials: number }[];
}

export interface SurfaceProfile {
  surface_id: string;
  name: string;
  model: string;
  weight: number | null;
  avg_rate: number;
  coverage: number;
  top_pick: string | null;
  top_pick_rank: number | null;
  top_pick_rate: number | null;
  top_pick_mentions: number | null;
  agrees_with_majority: boolean;
  lean: 'wide' | 'mid' | 'narrow';
  lean_label: string;
}

export interface Pick {
  surface_id: string;
  name: string;
  entity: string | null;
  entity_rank: number | null;
  matches_overall: boolean;
}

export interface Mover {
  name: string;
  rank: number;
  previous_rank: number | null;
  delta: number | null;
}

export interface SourceBias {
  week_start: string | null;
  total_typed_responses: number;
  types: CitationType[];
  top_type: CitationType | null;
  top_named_type: CitationType | null;
  top_domain: CitationDomain | null;
}

export interface Analysis {
  consensus_index: number | null;
  divergence_index: number | null;
  grade: { code: string; label: string; emoji: string; desc: string };
  top_pick_agreement: { agree: number; total: number; picks: Pick[] };
  entity_consensus: EntityConsensus[];
  most_divisive: EntityConsensus | null;
  most_consistent: EntityConsensus | null;
  surface_profiles: SurfaceProfile[];
  pairwise_agreement: { surface_ids: string[]; values: (number | null)[][] };
  movers: { risers: Mover[]; fallers: Mover[]; newcomers: Mover[] };
  source_bias: SourceBias | null;
  headlines: string[];
}

export interface Bundle {
  meta: Meta;
  category: CategoryRow & { weeks_measured?: number | null; latest_week?: string | null };
  rankings: Ranking[];
  history: History;
  matrix: Matrix;
  citations: Citations | null;
  analysis: Analysis;
}
