import { describe, expect, it } from 'vitest';
import { BoardGrid } from '../../assets/scripts/domain/model/BoardGrid';
import { IRandom } from '../../assets/scripts/domain/ports/IRandom';
import { BoardInitializer } from '../../assets/scripts/domain/services/BoardInitializer';
import { DeadlockDetector } from '../../assets/scripts/domain/services/DeadlockDetector';
import { FloodFillMatchFinder } from '../../assets/scripts/domain/services/FloodFillMatchFinder';
import { QuadraticBlastScoreCalculator } from '../../assets/scripts/domain/services/QuadraticBlastScoreCalculator';
import { SmartShuffleStrategy } from '../../assets/scripts/domain/services/SmartShuffleStrategy';
import { createTestConfig } from '../helpers/BoardTestBuilder';
import { Mulberry32Random } from '../helpers/Mulberry32Random';

describe('QuadraticBlastScoreCalculator & BoardInitializer', () => {
  it('calculates quadratic group scores and blast chain bonuses accurately', () => {
    const calc = new QuadraticBlastScoreCalculator();
    const scoring = createTestConfig().scoring;

    expect(calc.calculateGroupScore(1, scoring)).toBe(0);
    expect(calc.calculateGroupScore(2, scoring)).toBe(4);
    expect(calc.calculateGroupScore(3, scoring)).toBe(7);
    expect(calc.calculateGroupScore(5, scoring)).toBe(19);
    expect(calc.calculateGroupScore(7, scoring)).toBe(39);
    expect(calc.calculateGroupScore(9, scoring)).toBe(67);

    expect(calc.calculateBlastScore(0, 2, scoring)).toBe(0);
    expect(calc.calculateBlastScore(9, 0, scoring)).toBe(27);
    expect(calc.calculateBlastScore(15, 2, scoring)).toBe(65);
  });

  it('initializes a full board and resolves an initial checkerboard deadlock automatically', () => {
    const sequence = [0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0];
    let idx = 0;
    const checkerboardRandom: IRandom = {
      nextInt: (_min, max) => {
        const val = sequence[idx % sequence.length];
        idx += 1;
        return val % max;
      },
    };

    const finder = new FloodFillMatchFinder();
    const deadlock = new DeadlockDetector(finder);
    const shuffle = new SmartShuffleStrategy(new Mulberry32Random(11), finder);
    const initializer = new BoardInitializer(checkerboardRandom, deadlock, shuffle);

    const grid = new BoardGrid(4, 4);
    const config = createTestConfig({ cols: 4, rows: 4, minGroupSize: 2 });
    initializer.initialize(grid, config);

    expect(grid.getAllOccupied()).toHaveLength(16);
    expect(deadlock.isDeadlock(grid, config.minGroupSize)).toBe(false);
  });
});
