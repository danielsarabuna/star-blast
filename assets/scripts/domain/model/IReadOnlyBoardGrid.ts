import { BoardSnapshot } from '../../common/types/GameStateTypes';
import { GridCoord } from '../../common/types/GridCoord';
import { TileModel } from '../../common/types/TileTypes';

export interface OccupiedCell {
  readonly coord: GridCoord;
  readonly tile: TileModel;
}

export interface IReadOnlyBoardGrid {
  readonly cols: number;
  readonly rows: number;
  isInside(coord: GridCoord): boolean;
  get(coord: GridCoord): TileModel | null;
  getAllOccupied(): OccupiedCell[];
  toSnapshot(): BoardSnapshot;
}
