import { GridCoord } from '../../common/types/GridCoord';
import { LevelConfig } from '../../common/types/LevelConfig';
import { SuperTileType } from '../../common/types/TileTypes';
import { IReadOnlyBoardGrid } from '../model/IReadOnlyBoardGrid';
import { ISuperTileEffect } from './ISuperTileEffect';

export class ColumnClearEffect implements ISuperTileEffect {
  public readonly superType = SuperTileType.ColRocket;

  public getAffectedCoords(
    grid: IReadOnlyBoardGrid,
    origin: GridCoord,
    _config: LevelConfig
  ): GridCoord[] {
    const result: GridCoord[] = [];
    for (let row = 0; row < grid.rows; row++) {
      const coord: GridCoord = { col: origin.col, row };
      if (grid.isInside(coord)) {
        result.push(coord);
      }
    }
    return result;
  }
}
