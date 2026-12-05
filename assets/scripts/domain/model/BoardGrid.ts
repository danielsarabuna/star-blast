import { BoardSnapshot } from '../../common/types/GameStateTypes';
import { GridCoord } from '../../common/types/GridCoord';
import { TileId, TileModel } from '../../common/types/TileTypes';
import { IReadOnlyBoardGrid, OccupiedCell } from './IReadOnlyBoardGrid';

export class BoardGrid implements IReadOnlyBoardGrid {
  public readonly cols: number;
  public readonly rows: number;
  private readonly cells: Array<Array<TileModel | null>>;
  private nextId = 1;

  constructor(cols: number, rows: number) {
    if (
      !Number.isInteger(cols) ||
      !Number.isInteger(rows) ||
      cols <= 0 ||
      rows <= 0
    ) {
      throw new Error(`Invalid board dimensions: ${cols}x${rows}`);
    }
    this.cols = cols;
    this.rows = rows;
    this.cells = [];
    for (let c = 0; c < cols; c++) {
      const column: Array<TileModel | null> = [];
      for (let r = 0; r < rows; r++) {
        column.push(null);
      }
      this.cells.push(column);
    }
  }

  public allocateTileId(): TileId {
    const id = this.nextId;
    this.nextId += 1;
    return id;
  }

  public isInside(coord: GridCoord): boolean {
    return (
      Number.isInteger(coord.col) &&
      Number.isInteger(coord.row) &&
      coord.col >= 0 &&
      coord.col < this.cols &&
      coord.row >= 0 &&
      coord.row < this.rows
    );
  }

  public get(coord: GridCoord): TileModel | null {
    if (!this.isInside(coord)) {
      return null;
    }
    return this.cells[coord.col][coord.row];
  }

  public set(coord: GridCoord, tile: TileModel | null): void {
    if (!this.isInside(coord)) {
      throw new Error(`Coordinate out of bounds: (${coord.col}, ${coord.row})`);
    }
    if (tile !== null && tile.id >= this.nextId) {
      this.nextId = tile.id + 1;
    }
    this.cells[coord.col][coord.row] = tile;
  }

  public clear(coord: GridCoord): TileModel | null {
    const existing = this.get(coord);
    if (this.isInside(coord)) {
      this.cells[coord.col][coord.row] = null;
    }
    return existing;
  }

  public swap(a: GridCoord, b: GridCoord): void {
    if (!this.isInside(a) || !this.isInside(b)) {
      throw new Error(
        `Cannot swap out-of-bounds coordinates: (${a.col},${a.row}) <-> (${b.col},${b.row})`
      );
    }
    const tileA = this.cells[a.col][a.row];
    const tileB = this.cells[b.col][b.row];
    this.cells[a.col][a.row] = tileB;
    this.cells[b.col][b.row] = tileA;
  }

  public getAllOccupied(): OccupiedCell[] {
    const result: OccupiedCell[] = [];
    for (let c = 0; c < this.cols; c++) {
      for (let r = 0; r < this.rows; r++) {
        const tile = this.cells[c][r];
        if (tile !== null) {
          result.push({ coord: { col: c, row: r }, tile });
        }
      }
    }
    return result;
  }

  public toSnapshot(): BoardSnapshot {
    const copy: Array<ReadonlyArray<TileModel | null>> = [];
    for (let c = 0; c < this.cols; c++) {
      copy.push(this.cells[c].slice());
    }
    return {
      cols: this.cols,
      rows: this.rows,
      cells: copy,
    };
  }
}
