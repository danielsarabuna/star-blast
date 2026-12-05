import { GridCoord } from '../../common/types/GridCoord';
import { LevelConfig } from '../../common/types/LevelConfig';
import { SuperTileType } from '../../common/types/TileTypes';
import { IReadOnlyBoardGrid } from '../model/IReadOnlyBoardGrid';
import { ISuperTileEffect } from './ISuperTileEffect';

export class FullBoardClearEffect implements ISuperTileEffect {
  public readonly superType = SuperTileType.FullBoardBomb;

  public getAffectedCoords(
    grid: IReadOnlyBoardGrid,
    _origin: GridCoord,
    _config: LevelConfig
  ): GridCoord[] {
    const result: GridCoord[] = [];
    for (let col = 0; col < grid.cols; col++) {
      for (let row = 0; row < grid.rows; row++) {
        result.push({ col, row });
      }
    }
    return result;
  }
}
