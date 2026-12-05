export interface GridCoord {
  readonly col: number;
  readonly row: number;
}

export function coordKey(coord: GridCoord): string {
  return `${coord.col}:${coord.row}`;
}

export function coordsEqual(a: GridCoord, b: GridCoord): boolean {
  return a.col === b.col && a.row === b.row;
}
