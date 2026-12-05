import { TileFallMove } from '../../common/events/ResolutionStep';
import { BoardGrid } from '../model/BoardGrid';

export interface IShuffleStrategy {
  shuffle(grid: BoardGrid, minGroupSize: number): TileFallMove[];
}
