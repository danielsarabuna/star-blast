import { ResolutionStep } from '../../common/events/ResolutionStep';
import { BoosterType } from '../../common/types/BoosterTypes';
import { GridCoord } from '../../common/types/GridCoord';
import { LevelConfig } from '../../common/types/LevelConfig';
import { BoardGrid } from '../model/BoardGrid';

export interface BoosterExecutionResult {
  readonly applied: boolean;
  readonly steps: ResolutionStep[];
  readonly scoreDelta: number;
  readonly needsGravity: boolean;
}

export interface IBoosterStrategy {
  readonly boosterType: BoosterType;
  readonly requiredTargets: 1 | 2;
  execute(
    grid: BoardGrid,
    targets: readonly GridCoord[],
    config: LevelConfig
  ): BoosterExecutionResult;
}
