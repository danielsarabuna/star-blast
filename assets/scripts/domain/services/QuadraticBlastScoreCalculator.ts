import { ScoreConfig } from '../../common/types/LevelConfig';

export class QuadraticBlastScoreCalculator {
  public calculateGroupScore(groupSize: number, scoring: ScoreConfig): number {
    if (groupSize < 2) {
      return 0;
    }
    const extra = groupSize - 2;
    return scoring.groupBasePoints * groupSize + extra * extra;
  }

  public calculateBlastScore(
    clearedTilesCount: number,
    chainDetonationsCount: number,
    scoring: ScoreConfig
  ): number {
    if (clearedTilesCount <= 0) {
      return 0;
    }
    const bonusChains = chainDetonationsCount > 0 ? chainDetonationsCount : 0;
    return (
      scoring.blastTilePoints * clearedTilesCount +
      scoring.chainBonusPoints * bonusChains
    );
  }
}
