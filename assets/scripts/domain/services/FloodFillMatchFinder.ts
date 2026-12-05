import { coordKey, GridCoord } from '../../common/types/GridCoord';
import { TileKind } from '../../common/types/TileTypes';
import { IReadOnlyBoardGrid } from '../model/IReadOnlyBoardGrid';

const ORTHOGONAL_DIRS: ReadonlyArray<GridCoord> = [
  { col: 0, row: 1 },
  { col: 0, row: -1 },
  { col: 1, row: 0 },
  { col: -1, row: 0 },
];

export class FloodFillMatchFinder {
  public findGroup(grid: IReadOnlyBoardGrid, origin: GridCoord): GridCoord[] {
    const startTile = grid.get(origin);
    if (startTile === null || startTile.kind !== TileKind.Normal) {
      return [];
    }

    const targetColor = startTile.color;
    const visited = new Set<string>();
    const queue: GridCoord[] = [origin];
    const group: GridCoord[] = [];
    visited.add(coordKey(origin));

    let head = 0;
    while (head < queue.length) {
      const current = queue[head];
      head += 1;
      group.push(current);

      for (let i = 0; i < ORTHOGONAL_DIRS.length; i++) {
        const dir = ORTHOGONAL_DIRS[i];
        const next: GridCoord = {
          col: current.col + dir.col,
          row: current.row + dir.row,
        };
        if (!grid.isInside(next)) {
          continue;
        }
        const key = coordKey(next);
        if (visited.has(key)) {
          continue;
        }
        const tile = grid.get(next);
        if (tile !== null && tile.kind === TileKind.Normal && tile.color === targetColor) {
          visited.add(key);
          queue.push(next);
        }
      }
    }

    return group;
  }

  public hasAnyValidGroup(grid: IReadOnlyBoardGrid, minGroupSize: number): boolean {
    if (minGroupSize <= 1) {
      return grid.getAllOccupied().some((item) => item.tile.kind === TileKind.Normal);
    }

    if (minGroupSize === 2) {
      for (let c = 0; c < grid.cols; c++) {
        for (let r = 0; r < grid.rows; r++) {
          const tile = grid.get({ col: c, row: r });
          if (tile === null || tile.kind !== TileKind.Normal) {
            continue;
          }
          const right = grid.get({ col: c + 1, row: r });
          if (right !== null && right.kind === TileKind.Normal && right.color === tile.color) {
            return true;
          }
          const up = grid.get({ col: c, row: r + 1 });
          if (up !== null && up.kind === TileKind.Normal && up.color === tile.color) {
            return true;
          }
        }
      }
      return false;
    }

    const visited = new Set<string>();
    for (let c = 0; c < grid.cols; c++) {
      for (let r = 0; r < grid.rows; r++) {
        const coord: GridCoord = { col: c, row: r };
        const key = coordKey(coord);
        if (visited.has(key)) {
          continue;
        }
        const group = this.findGroup(grid, coord);
        for (let i = 0; i < group.length; i++) {
          visited.add(coordKey(group[i]));
        }
        if (group.length >= minGroupSize) {
          return true;
        }
      }
    }
    return false;
  }
}
