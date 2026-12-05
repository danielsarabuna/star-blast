import { BoosterSnapshot } from './BoosterTypes';
import { TileColor } from './TileTypes';

export interface SuperTileThresholds {
  readonly rocketMin: number;
  readonly radiusBombMin: number;
  readonly fullBoardMin: number;
}

export interface ScoreConfig {
  readonly groupBasePoints: number;
  readonly blastTilePoints: number;
  readonly chainBonusPoints: number;
}

export interface LevelConfig {
  readonly cols: number;
  readonly rows: number;
  readonly colors: readonly TileColor[];
  readonly minGroupSize: number;
  readonly maxMoves: number;
  readonly targetScore: number;
  readonly maxShuffles: number;
  readonly superTileThresholds: SuperTileThresholds;
  readonly superBombRadius: number;
  readonly boosterBombRadius: number;
  readonly initialBoosters: BoosterSnapshot;
  readonly scoring: ScoreConfig;
}
