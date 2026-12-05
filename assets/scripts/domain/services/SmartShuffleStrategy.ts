import { TileFallMove } from '../../common/events/ResolutionStep';
import { coordKey, coordsEqual, GridCoord } from '../../common/types/GridCoord';
import { TileColor, TileId, TileKind, TileModel } from '../../common/types/TileTypes';
import { BoardGrid } from '../model/BoardGrid';
import { IRandom } from '../ports/IRandom';
import { FloodFillMatchFinder } from './FloodFillMatchFinder';
import { IShuffleStrategy } from './IShuffleStrategy';

const MAX_RANDOM_ATTEMPTS = 10;

const ORTHOGONAL_DIRS: readonly GridCoord[] = [
  { col: 1, row: 0 },
  { col: -1, row: 0 },
  { col: 0, row: 1 },
  { col: 0, row: -1 },
];

export class SmartShuffleStrategy implements IShuffleStrategy {
  constructor(
    private readonly random: IRandom,
    private readonly matchFinder: FloodFillMatchFinder
  ) {}

  public shuffle(grid: BoardGrid, minGroupSize: number): TileFallMove[] {
    const occupied = grid.getAllOccupied();
    if (occupied.length <= 1) {
      return [];
    }

    const originalPositions = new Map<TileId, GridCoord>();
    const coords: GridCoord[] = [];
    const tiles: TileModel[] = [];

    for (const item of occupied) {
      originalPositions.set(item.tile.id, item.coord);
      coords.push(item.coord);
      tiles.push(item.tile);
    }

    for (let attempt = 0; attempt < MAX_RANDOM_ATTEMPTS; attempt++) {
      this.fisherYatesShuffle(tiles);
      this.applyTilesToGrid(grid, coords, tiles);
      if (this.matchFinder.hasAnyValidGroup(grid, minGroupSize)) {
        return this.buildMoves(grid, originalPositions);
      }
    }

    this.guaranteeValidGroup(grid, minGroupSize);
    return this.buildMoves(grid, originalPositions);
  }

  private fisherYatesShuffle(items: TileModel[]): void {
    for (let i = items.length - 1; i > 0; i--) {
      const j = this.random.nextInt(0, i + 1);
      const tmp = items[i];
      items[i] = items[j];
      items[j] = tmp;
    }
  }

  private applyTilesToGrid(
    grid: BoardGrid,
    coords: readonly GridCoord[],
    tiles: readonly TileModel[]
  ): void {
    for (let i = 0; i < coords.length; i++) {
      grid.set(coords[i], tiles[i]);
    }
  }

  private guaranteeValidGroup(grid: BoardGrid, minGroupSize: number): void {
    const countsByColor = new Map<TileColor, number>();

    for (const item of grid.getAllOccupied()) {
      if (item.tile.kind !== TileKind.Normal) {
        continue;
      }
      countsByColor.set(
        item.tile.color,
        (countsByColor.get(item.tile.color) || 0) + 1
      );
    }

    let chosenColor: TileColor | null = null;
    countsByColor.forEach((count, color) => {
      if (chosenColor === null && count >= minGroupSize) {
        chosenColor = color;
      }
    });

    if (chosenColor === null) {
      return;
    }

    const snakePath = this.buildConnectedPath(grid, minGroupSize);
    if (snakePath.length < minGroupSize) {
      return;
    }

    const lockedKeys = new Set<string>();
    for (let i = 0; i < minGroupSize; i++) {
      const targetCoord = snakePath[i];
      const current = grid.get(targetCoord);
      if (
        current === null ||
        current.kind !== TileKind.Normal ||
        current.color !== chosenColor
      ) {
        const donorCoord = this.findColorOutsideLocked(
          grid,
          chosenColor,
          lockedKeys
        );
        if (donorCoord !== null) {
          grid.swap(targetCoord, donorCoord);
        }
      }
      lockedKeys.add(coordKey(targetCoord));
    }
  }

  private buildConnectedPath(grid: BoardGrid, targetLength: number): GridCoord[] {
    const visited = new Set<string>();
    for (const item of grid.getAllOccupied()) {
      const startKey = coordKey(item.coord);
      if (visited.has(startKey)) {
        continue;
      }
      visited.add(startKey);
      const component: GridCoord[] = [item.coord];
      let head = 0;

      while (head < component.length && component.length < targetLength) {
        const current = component[head];
        head += 1;

        for (const dir of ORTHOGONAL_DIRS) {
          const next: GridCoord = {
            col: current.col + dir.col,
            row: current.row + dir.row,
          };
          const nextKey = coordKey(next);
          if (visited.has(nextKey) || grid.get(next) === null) {
            continue;
          }
          visited.add(nextKey);
          component.push(next);
          if (component.length >= targetLength) {
            return component;
          }
        }
      }

      if (component.length >= targetLength) {
        return component;
      }
    }
    return [];
  }

  private findColorOutsideLocked(
    grid: BoardGrid,
    color: TileColor,
    lockedKeys: Set<string>
  ): GridCoord | null {
    for (const item of grid.getAllOccupied()) {
      if (
        item.tile.kind === TileKind.Normal &&
        item.tile.color === color &&
        !lockedKeys.has(coordKey(item.coord))
      ) {
        return item.coord;
      }
    }
    return null;
  }

  private buildMoves(
    grid: BoardGrid,
    originalPositions: Map<TileId, GridCoord>
  ): TileFallMove[] {
    const moves: TileFallMove[] = [];
    for (const { coord, tile } of grid.getAllOccupied()) {
      const from = originalPositions.get(tile.id);
      if (from && !coordsEqual(from, coord)) {
        moves.push({ tileId: tile.id, from, to: coord });
      }
    }
    return moves;
  }
}
