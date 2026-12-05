import { BoosterSnapshot } from '../types/BoosterTypes';
import { GameOutcome, MatchProgress } from '../types/GameStateTypes';
import { GridCoord } from '../types/GridCoord';
import { SuperTileType, TileId, TileModel } from '../types/TileTypes';

export interface TileFallMove {
  readonly tileId: TileId;
  readonly from: GridCoord;
  readonly to: GridCoord;
}

export interface TileSpawnInfo {
  readonly tile: TileModel;
  readonly to: GridCoord;
  readonly spawnOrderInColumn: number;
}

export interface BlastWave {
  readonly waveIndex: number;
  readonly triggerCoord: GridCoord;
  readonly triggerType: SuperTileType | 'booster_bomb';
  readonly clearedTileIds: readonly TileId[];
}

export type ResolutionStep =
  | {
      readonly type: 'group_blasted';
      readonly origin: GridCoord;
      readonly tileIds: readonly TileId[];
      readonly scoreDelta: number;
    }
  | {
      readonly type: 'super_tile_spawned';
      readonly coord: GridCoord;
      readonly tile: TileModel;
    }
  | {
      readonly type: 'blast_waves';
      readonly waves: readonly BlastWave[];
      readonly scoreDelta: number;
    }
  | {
      readonly type: 'tiles_swapped';
      readonly a: GridCoord;
      readonly b: GridCoord;
      readonly tileAId: TileId;
      readonly tileBId: TileId;
    }
  | {
      readonly type: 'gravity_applied';
      readonly moves: readonly TileFallMove[];
    }
  | {
      readonly type: 'tiles_refilled';
      readonly spawns: readonly TileSpawnInfo[];
    }
  | {
      readonly type: 'board_shuffled';
      readonly shuffleNumber: number;
      readonly maxShuffles: number;
      readonly moves: readonly TileFallMove[];
    }
  | {
      readonly type: 'progress_updated';
      readonly score: number;
      readonly targetScore: number;
      readonly movesLeft: number;
      readonly boosters: BoosterSnapshot;
    }
  | {
      readonly type: 'game_finished';
      readonly outcome: Exclude<GameOutcome, { status: 'ongoing' }>;
    };

export interface TurnResult {
  readonly steps: readonly ResolutionStep[];
  readonly finalProgress: MatchProgress;
  readonly outcome: GameOutcome;
}
