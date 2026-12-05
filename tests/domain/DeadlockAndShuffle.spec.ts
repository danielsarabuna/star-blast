import { describe, expect, it } from 'vitest';
import { TileColor, TileKind } from '../../assets/scripts/common/types/TileTypes';
import { DeadlockDetector } from '../../assets/scripts/domain/services/DeadlockDetector';
import { FloodFillMatchFinder } from '../../assets/scripts/domain/services/FloodFillMatchFinder';
import { SmartShuffleStrategy } from '../../assets/scripts/domain/services/SmartShuffleStrategy';
import { buildGridFromStrings } from '../helpers/BoardTestBuilder';
import { Mulberry32Random } from '../helpers/Mulberry32Random';

describe('DeadlockDetector & SmartShuffleStrategy', () => {
  const finder = new FloodFillMatchFinder();
  const detector = new DeadlockDetector(finder);

  it('detects deadlock accurately and recognizes Super tiles as valid moves', () => {
    const deadlocked = buildGridFromStrings([
      'B G B G',
      'G B G B',
      'B G B G',
    ]);
    expect(detector.isDeadlock(deadlocked, 2)).toBe(true);

    const withSuper = buildGridFromStrings([
      'B G B G',
      'G H G B',
      'B G B G',
    ]);
    expect(detector.isDeadlock(withSuper, 2)).toBe(false);
  });

  it('preserves color histogram and TileIds while guaranteeing a valid move after shuffle', () => {
    const grid = buildGridFromStrings([
      'B G R Y',
      'G R Y B',
      'R Y B G',
      'Y B G R',
    ]);
    expect(detector.isDeadlock(grid, 2)).toBe(true);

    const countColors = (): Record<TileColor, number> => {
      const hist: Record<TileColor, number> = {
        [TileColor.Blue]: 0,
        [TileColor.Green]: 0,
        [TileColor.Purple]: 0,
        [TileColor.Red]: 0,
        [TileColor.Yellow]: 0,
      };
      for (const item of grid.getAllOccupied()) {
        if (item.tile.kind === TileKind.Normal) {
          hist[item.tile.color] += 1;
        }
      }
      return hist;
    };

    const beforeIds = new Set(grid.getAllOccupied().map((o) => o.tile.id));
    const beforeHist = countColors();

    const strategy = new SmartShuffleStrategy(new Mulberry32Random(7), finder);
    const moves = strategy.shuffle(grid, 2);

    expect(detector.isDeadlock(grid, 2)).toBe(false);
    expect(moves.length).toBeGreaterThan(0);

    const afterIds = new Set(grid.getAllOccupied().map((o) => o.tile.id));
    expect(afterIds).toEqual(beforeIds);
    expect(countColors()).toEqual(beforeHist);
  });

  it('falls back to guaranteeValidGroup when random shuffle attempts keep producing deadlocks', () => {
    const grid = buildGridFromStrings([
      'B G B G',
      'G B G B',
      'B G B G',
    ]);
    const identityRandom = {
      nextInt: (_min: number, max: number) => max - 1,
    };

    const strategy = new SmartShuffleStrategy(identityRandom, finder);
    strategy.shuffle(grid, 3);

    expect(detector.isDeadlock(grid, 3)).toBe(false);
  });
});
