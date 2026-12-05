import { TileKind } from '../../common/types/TileTypes';
import { IReadOnlyBoardGrid } from '../model/IReadOnlyBoardGrid';
import { FloodFillMatchFinder } from './FloodFillMatchFinder';

export interface IDeadlockDetector {
  isDeadlock(grid: IReadOnlyBoardGrid, minGroupSize: number): boolean;
}

export class DeadlockDetector implements IDeadlockDetector {
  constructor(private readonly matchFinder: FloodFillMatchFinder) {}

  public isDeadlock(grid: IReadOnlyBoardGrid, minGroupSize: number): boolean {
    const occupied = grid.getAllOccupied();
    for (let i = 0; i < occupied.length; i++) {
      if (occupied[i].tile.kind === TileKind.Super) {
        return false;
      }
    }
    return !this.matchFinder.hasAnyValidGroup(grid, minGroupSize);
  }
}
