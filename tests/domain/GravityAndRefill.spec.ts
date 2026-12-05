import { describe, expect, it } from 'vitest';
import { ColumnGravityResolver } from '../../assets/scripts/domain/services/ColumnGravityResolver';
import {
  assertDefined,
  buildGridFromStrings,
  createTestConfig,
} from '../helpers/BoardTestBuilder';
import { Mulberry32Random } from '../helpers/Mulberry32Random';

describe('ColumnGravityResolver', () => {
  it('compacts tiles downward preserving TileIds (including Super tiles) and refills all empty cells', () => {
    const grid = buildGridFromStrings([
      'H G .',
      '. . R',
      'B . .',
      '. Y .',
    ]);

    const superTile = grid.get({ col: 0, row: 3 });
    const blueTile = grid.get({ col: 0, row: 1 });
    const greenTile = grid.get({ col: 1, row: 3 });
    const yellowTile = grid.get({ col: 1, row: 0 });
    const redTile = grid.get({ col: 2, row: 2 });
    assertDefined(superTile);
    assertDefined(blueTile);
    assertDefined(greenTile);
    assertDefined(yellowTile);
    assertDefined(redTile);

    const resolver = new ColumnGravityResolver(new Mulberry32Random(123));
    const config = createTestConfig({ cols: 3, rows: 4 });
    const result = resolver.applyGravityAndRefill(grid, config.colors);

    expect(grid.get({ col: 0, row: 0 })?.id).toBe(blueTile.id);
    expect(grid.get({ col: 0, row: 1 })?.id).toBe(superTile.id);

    expect(grid.get({ col: 1, row: 0 })?.id).toBe(yellowTile.id);
    expect(grid.get({ col: 1, row: 1 })?.id).toBe(greenTile.id);

    expect(grid.get({ col: 2, row: 0 })?.id).toBe(redTile.id);

    expect(result.moves).toHaveLength(4);
    expect(result.spawns).toHaveLength(7);

    const occupied = grid.getAllOccupied();
    expect(occupied).toHaveLength(12);
    expect(new Set(occupied.map((o) => o.tile.id)).size).toBe(12);
  });
});
