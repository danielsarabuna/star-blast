import { GridCoord } from '../../common/types/GridCoord';
import { LevelConfig } from '../../common/types/LevelConfig';
import { SuperTileType } from '../../common/types/TileTypes';
import { IReadOnlyBoardGrid } from '../model/IReadOnlyBoardGrid';
import { ISuperTileEffect } from './ISuperTileEffect';

export class RowClearEffect implements ISuperTileEffect {
  public readonly superType = SuperTileType.RowRocket;

  public getAffectedCoords(
    grid: IReadOnlyBoardGrid,
    origin: GridCoord,
    _config: LevelConfig
  ): GridCoord[] {
    const result: GridCoord[] = [];
    for (let col = 0; col < grid.cols; col++) {
      const coord: GridCoord = { col, row: origin.row };
      if (grid.isInside(coord)) {
        result.push(coord);
      }
    }
    return result;
  }
}
