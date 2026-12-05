import { LevelConfig } from '../../common/types/LevelConfig';
import { TileKind, TileModel } from '../../common/types/TileTypes';
import { BoardGrid } from '../model/BoardGrid';
import { IRandom } from '../ports/IRandom';
import { IDeadlockDetector } from './DeadlockDetector';
import { IShuffleStrategy } from './IShuffleStrategy';

export interface IBoardInitializer {
  initialize(grid: BoardGrid, config: LevelConfig): void;
}

export class BoardInitializer implements IBoardInitializer {
  constructor(
    private readonly random: IRandom,
    private readonly deadlockDetector: IDeadlockDetector,
    private readonly shuffleStrategy: IShuffleStrategy
  ) {}

  public initialize(grid: BoardGrid, config: LevelConfig): void {
    const colors = config.colors;
    for (let col = 0; col < grid.cols; col++) {
      for (let row = 0; row < grid.rows; row++) {
        const color = colors[this.random.nextInt(0, colors.length)];
        const tile: TileModel = {
          id: grid.allocateTileId(),
          kind: TileKind.Normal,
          color,
        };
        grid.set({ col, row }, tile);
      }
    }

    if (this.deadlockDetector.isDeadlock(grid, config.minGroupSize)) {
      this.shuffleStrategy.shuffle(grid, config.minGroupSize);
    }
  }
}
