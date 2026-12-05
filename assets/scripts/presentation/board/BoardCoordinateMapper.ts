import { GridCoord } from '../../common/types/GridCoord';

export interface BoardMetrics {
  readonly tileWidth: number;
  readonly tileHeight: number;
  readonly pitchX: number;
  readonly pitchY: number;
}

export class BoardCoordinateMapper {
  public readonly tileWidth: number;
  public readonly tileHeight: number;
  public readonly pitchX: number;
  public readonly pitchY: number;

  constructor(
    public readonly cols: number,
    public readonly rows: number,
    metrics: BoardMetrics
  ) {
    this.tileWidth = metrics.tileWidth;
    this.tileHeight = metrics.tileHeight;
    this.pitchX = metrics.pitchX;
    this.pitchY = metrics.pitchY;
  }

  public gridToLocal(col: number, row: number): { x: number; y: number } {
    const x = (col - (this.cols - 1) / 2) * this.pitchX;
    const y = (row - (this.rows - 1) / 2) * this.pitchY;
    return { x, y };
  }

  public localToGrid(localX: number, localY: number): GridCoord | null {
    const col = Math.round(localX / this.pitchX + (this.cols - 1) / 2);
    const row = Math.round(localY / this.pitchY + (this.rows - 1) / 2);
    if (col < 0 || col >= this.cols || row < 0 || row >= this.rows) {
      return null;
    }
    return { col, row };
  }

  public getZIndex(row: number): number {
    return row * 10;
  }

  public getBoardPixelWidth(): number {
    return (this.cols - 1) * this.pitchX + this.tileWidth;
  }

  public getBoardPixelHeight(): number {
    return (this.rows - 1) * this.pitchY + this.tileHeight;
  }
}
