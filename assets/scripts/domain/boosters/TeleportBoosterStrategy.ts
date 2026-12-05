import { BoosterType } from '../../common/types/BoosterTypes';
import { coordsEqual, GridCoord } from '../../common/types/GridCoord';
import { LevelConfig } from '../../common/types/LevelConfig';
import { BoardGrid } from '../model/BoardGrid';
import { BoosterExecutionResult, IBoosterStrategy } from './IBoosterStrategy';

export class TeleportBoosterStrategy implements IBoosterStrategy {
  public readonly boosterType = BoosterType.Teleport;
  public readonly requiredTargets: 2 = 2;

  public execute(
    grid: BoardGrid,
    targets: readonly GridCoord[],
    _config: LevelConfig
  ): BoosterExecutionResult {
    if (targets.length < 2) {
      return { applied: false, steps: [], scoreDelta: 0, needsGravity: false };
    }

    const a = targets[0];
    const b = targets[1];
    if (coordsEqual(a, b) || !grid.isInside(a) || !grid.isInside(b)) {
      return { applied: false, steps: [], scoreDelta: 0, needsGravity: false };
    }

    const tileA = grid.get(a);
    const tileB = grid.get(b);
    if (tileA === null || tileB === null) {
      return { applied: false, steps: [], scoreDelta: 0, needsGravity: false };
    }

    grid.swap(a, b);

    return {
      applied: true,
      steps: [
        {
          type: 'tiles_swapped',
          a,
          b,
          tileAId: tileA.id,
          tileBId: tileB.id,
        },
      ],
      scoreDelta: 0,
      needsGravity: false,
    };
  }
}
