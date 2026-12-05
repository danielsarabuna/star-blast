import { GridCoord } from '../../common/types/GridCoord';
import { LevelConfig } from '../../common/types/LevelConfig';
import { SuperTileType } from '../../common/types/TileTypes';
import { IReadOnlyBoardGrid } from '../model/IReadOnlyBoardGrid';
import { ISuperTileEffect } from './ISuperTileEffect';

export function collectCoordsInRadius(
  grid: IReadOnlyBoardGrid,
  origin: GridCoord,
  radius: number
): GridCoord[] {
  const result: GridCoord[] = [];
  const minCol = Math.max(0, Math.ceil(origin.col - radius));
  const maxCol = Math.min(grid.cols - 1, Math.floor(origin.col + radius));
  const minRow = Math.max(0, Math.ceil(origin.row - radius));
  const maxRow = Math.min(grid.rows - 1, Math.floor(origin.row + radius));

  for (let col = minCol; col <= maxCol; col++) {
    for (let row = minRow; row <= maxRow; row++) {
      result.push({ col, row });
    }
  }
  return result;
}

export class RadiusClearEffect implements ISuperTileEffect {
  public readonly superType = SuperTileType.RadiusBomb;

  public getAffectedCoords(
    grid: IReadOnlyBoardGrid,
    origin: GridCoord,
    config: LevelConfig
  ): GridCoord[] {
    return collectCoordsInRadius(grid, origin, config.superBombRadius);
  }
}
