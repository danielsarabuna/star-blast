import { describe, expect, it } from 'vitest';
import { FloodFillMatchFinder } from '../../assets/scripts/domain/services/FloodFillMatchFinder';
import { buildGridFromStrings } from '../helpers/BoardTestBuilder';

describe('FloodFillMatchFinder', () => {
  const finder = new FloodFillMatchFinder();

  it('finds single tiles, pairs, and complex L/U-shaped orthogonal groups', () => {
    const grid = buildGridFromStrings([
      'R B B B G',
      'R G Y B G',
      'R G B B Y',
      'G R R Y Y',
    ]);

    expect(finder.findGroup(grid, { col: 2, row: 2 })).toHaveLength(1);
    expect(finder.findGroup(grid, { col: 1, row: 0 })).toHaveLength(2);
    expect(finder.findGroup(grid, { col: 3, row: 0 })).toHaveLength(3);
    expect(finder.findGroup(grid, { col: 1, row: 3 })).toHaveLength(6);
    expect(finder.findGroup(grid, { col: 0, row: 3 })).toHaveLength(3);
  });

  it('does NOT connect diagonal tiles or bridge through Super tiles', () => {
    const grid = buildGridFromStrings([
      'B G B',
      'G H G',
      'B G B',
    ]);

    expect(finder.findGroup(grid, { col: 0, row: 0 })).toHaveLength(1);
    expect(finder.findGroup(grid, { col: 2, row: 2 })).toHaveLength(1);
    expect(finder.findGroup(grid, { col: 1, row: 0 })).toHaveLength(1);
    expect(finder.findGroup(grid, { col: 1, row: 2 })).toHaveLength(1);
    expect(finder.findGroup(grid, { col: 1, row: 1 })).toHaveLength(0);
    expect(finder.hasAnyValidGroup(grid, 2)).toBe(false);
  });

  it('respects minGroupSize >= 3 in hasAnyValidGroup', () => {
    const pairsOnly = buildGridFromStrings([
      'B B G',
      'R Y G',
      'R Y P',
    ]);
    expect(finder.hasAnyValidGroup(pairsOnly, 2)).toBe(true);
    expect(finder.hasAnyValidGroup(pairsOnly, 3)).toBe(false);

    const hasTriple = buildGridFromStrings([
      'B B B',
      'R Y G',
      'G R Y',
    ]);
    expect(finder.hasAnyValidGroup(hasTriple, 3)).toBe(true);
  });
});
