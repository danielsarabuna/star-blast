import { GridCoord } from '../../common/types/GridCoord';
import { LevelConfig } from '../../common/types/LevelConfig';
import { SuperTileType } from '../../common/types/TileTypes';
import { IRandom } from '../ports/IRandom';

export class ThresholdSuperTilePolicy {
  constructor(private readonly random: IRandom) {}

  public determineSuperTile(
    groupCoords: readonly GridCoord[],
    config: LevelConfig
  ): SuperTileType | null {
    const count = groupCoords.length;
    const thresholds = config.superTileThresholds;

    if (count === 0 || count < thresholds.rocketMin) {
      return null;
    }
    if (count >= thresholds.fullBoardMin) {
      return SuperTileType.FullBoardBomb;
    }
    if (count >= thresholds.radiusBombMin) {
      return SuperTileType.RadiusBomb;
    }

    let minCol = groupCoords[0].col;
    let maxCol = groupCoords[0].col;
    let minRow = groupCoords[0].row;
    let maxRow = groupCoords[0].row;

    for (let i = 1; i < groupCoords.length; i++) {
      const coord = groupCoords[i];
      if (coord.col < minCol) minCol = coord.col;
      if (coord.col > maxCol) maxCol = coord.col;
      if (coord.row < minRow) minRow = coord.row;
      if (coord.row > maxRow) maxRow = coord.row;
    }

    const spanX = maxCol - minCol;
    const spanY = maxRow - minRow;

    if (spanX > spanY) {
      return SuperTileType.RowRocket;
    }
    if (spanY > spanX) {
      return SuperTileType.ColRocket;
    }
    return this.random.nextInt(0, 2) === 0
      ? SuperTileType.RowRocket
      : SuperTileType.ColRocket;
  }
}
