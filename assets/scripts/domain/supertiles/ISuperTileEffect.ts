import { GridCoord } from '../../common/types/GridCoord';
import { LevelConfig } from '../../common/types/LevelConfig';
import { SuperTileType } from '../../common/types/TileTypes';
import { IReadOnlyBoardGrid } from '../model/IReadOnlyBoardGrid';

export interface ISuperTileEffect {
  readonly superType: SuperTileType;
  getAffectedCoords(
    grid: IReadOnlyBoardGrid,
    origin: GridCoord,
    config: LevelConfig
  ): GridCoord[];
}
