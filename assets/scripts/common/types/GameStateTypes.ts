import { BoosterSnapshot } from './BoosterTypes';
import { TileModel } from './TileTypes';

export interface BoardSnapshot {
  readonly cols: number;
  readonly rows: number;
  readonly cells: ReadonlyArray<ReadonlyArray<TileModel | null>>;
}

export interface MatchProgress {
  readonly score: number;
  readonly targetScore: number;
  readonly movesLeft: number;
  readonly shufflesUsed: number;
  readonly maxShuffles: number;
  readonly boosters: BoosterSnapshot;
}

export enum GameFlowState {
  Idle = 'idle',
  BoosterTargeting = 'booster_targeting',
  TeleportFirstSelected = 'teleport_first_selected',
  Resolving = 'resolving',
  Won = 'won',
  Lost = 'lost',
}

export type LoseReason = 'out_of_moves' | 'deadlock_after_max_shuffles';

export type GameOutcome =
  | { readonly status: 'ongoing' }
  | { readonly status: 'won' }
  | { readonly status: 'lost'; readonly reason: LoseReason };
