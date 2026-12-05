import { BoosterType } from '../../common/types/BoosterTypes';
import { GridCoord } from '../../common/types/GridCoord';
import { LevelConfig } from '../../common/types/LevelConfig';
import { BoardGrid } from '../model/BoardGrid';
import { QuadraticBlastScoreCalculator } from '../services/QuadraticBlastScoreCalculator';
import { ChainReactionResolver } from '../supertiles/ChainReactionResolver';
import { BoosterExecutionResult, IBoosterStrategy } from './IBoosterStrategy';

export class BombBoosterStrategy implements IBoosterStrategy {
  public readonly boosterType = BoosterType.Bomb;
  public readonly requiredTargets: 1 = 1;

  constructor(
    private readonly chainReactionResolver: ChainReactionResolver,
    private readonly scoreCalculator: QuadraticBlastScoreCalculator
  ) {}

  public execute(
    grid: BoardGrid,
    targets: readonly GridCoord[],
    config: LevelConfig
  ): BoosterExecutionResult {
    if (targets.length < 1 || !grid.isInside(targets[0])) {
      return { applied: false, steps: [], scoreDelta: 0, needsGravity: false };
    }

    const target = targets[0];
    const reaction = this.chainReactionResolver.resolveBoosterBomb(grid, target, config);
    if (reaction.totalClearedCount === 0) {
      return { applied: false, steps: [], scoreDelta: 0, needsGravity: false };
    }

    const scoreDelta = this.scoreCalculator.calculateBlastScore(
      reaction.totalClearedCount,
      reaction.chainDetonationsCount,
      config.scoring
    );

    return {
      applied: true,
      steps: [
        {
          type: 'blast_waves',
          waves: reaction.waves,
          scoreDelta,
        },
      ],
      scoreDelta,
      needsGravity: true,
    };
  }
}
