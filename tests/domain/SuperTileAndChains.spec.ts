import { describe, expect, it } from 'vitest';
import { SuperTileType } from '../../assets/scripts/common/types/TileTypes';
import { ChainReactionResolver } from '../../assets/scripts/domain/supertiles/ChainReactionResolver';
import { SuperTileEffectRegistry } from '../../assets/scripts/domain/supertiles/SuperTileEffectRegistry';
import { ThresholdSuperTilePolicy } from '../../assets/scripts/domain/supertiles/ThresholdSuperTilePolicy';
import { buildGridFromStrings, createTestConfig } from '../helpers/BoardTestBuilder';
import { Mulberry32Random } from '../helpers/Mulberry32Random';

describe('Super Tiles & Chain Reactions', () => {
  const config = createTestConfig();
  const registry = SuperTileEffectRegistry.createDefault();

  it('spawns RowRocket, ColRocket, RadiusBomb, and FullBoardBomb by group size and shape', () => {
    const policy = new ThresholdSuperTilePolicy(new Mulberry32Random(42));

    expect(
      policy.determineSuperTile(
        [
          { col: 0, row: 0 },
          { col: 1, row: 0 },
          { col: 2, row: 0 },
          { col: 3, row: 0 },
        ],
        config
      )
    ).toBeNull();

    expect(
      policy.determineSuperTile(
        [
          { col: 0, row: 0 },
          { col: 1, row: 0 },
          { col: 2, row: 0 },
          { col: 3, row: 0 },
          { col: 4, row: 0 },
        ],
        config
      )
    ).toBe(SuperTileType.RowRocket);

    expect(
      policy.determineSuperTile(
        [
          { col: 2, row: 0 },
          { col: 2, row: 1 },
          { col: 2, row: 2 },
          { col: 2, row: 3 },
          { col: 2, row: 4 },
          { col: 2, row: 5 },
        ],
        config
      )
    ).toBe(SuperTileType.ColRocket);

    expect(
      policy.determineSuperTile(
        Array.from({ length: 7 }, (_, i) => ({ col: i, row: 0 })),
        config
      )
    ).toBe(SuperTileType.RadiusBomb);

    expect(
      policy.determineSuperTile(
        Array.from({ length: 9 }, (_, i) => ({ col: i, row: 0 })),
        config
      )
    ).toBe(SuperTileType.FullBoardBomb);
  });

  it('executes all 4 SuperTileEffect strategies accurately within grid bounds', () => {
    const grid = buildGridFromStrings([
      'B G P R Y',
      'G P R Y B',
      'P R Y B G',
      'R Y B G P',
      'Y B G P R',
    ]);

    expect(
      registry.get(SuperTileType.RowRocket).getAffectedCoords(grid, { col: 2, row: 1 }, config)
    ).toHaveLength(5);

    expect(
      registry.get(SuperTileType.ColRocket).getAffectedCoords(grid, { col: 2, row: 1 }, config)
    ).toHaveLength(5);

    expect(
      registry
        .get(SuperTileType.RadiusBomb)
        .getAffectedCoords(
          grid,
          { col: 0, row: 0 },
          createTestConfig({ superBombRadius: 2 })
        )
    ).toHaveLength(9);

    expect(
      registry
        .get(SuperTileType.FullBoardBomb)
        .getAffectedCoords(grid, { col: 2, row: 2 }, config)
    ).toHaveLength(25);
  });

  it('resolves multi-wave Rocket -> Bomb -> Rocket chains without infinite cycles or duplicate tile IDs', () => {
    const grid = buildGridFromStrings([
      'B G P R Y',
      'G P R Y B',
      'H R O B G',
      'R Y B G P',
      'Y B V P R',
    ]);

    const resolver = new ChainReactionResolver(registry);
    const result = resolver.resolveSuperTile(
      grid,
      { col: 0, row: 2 },
      createTestConfig({ cols: 5, rows: 5, superBombRadius: 2 })
    );

    expect(result.waves).toHaveLength(3);
    expect(result.waves[0].waveIndex).toBe(0);
    expect(result.waves[0].triggerType).toBe(SuperTileType.RowRocket);
    expect(result.waves[1].waveIndex).toBe(1);
    expect(result.waves[1].triggerType).toBe(SuperTileType.RadiusBomb);
    expect(result.waves[2].waveIndex).toBe(2);
    expect(result.waves[2].triggerType).toBe(SuperTileType.ColRocket);
    expect(result.chainDetonationsCount).toBe(2);

    const allIds = result.waves.reduce<number[]>(
      (acc, wave) => acc.concat(wave.clearedTileIds),
      []
    );
    expect(new Set(allIds).size).toBe(allIds.length);
    expect(allIds.length).toBe(result.totalClearedCount);

    expect(grid.get({ col: 0, row: 2 })).toBeNull();
    expect(grid.get({ col: 2, row: 2 })).toBeNull();
    expect(grid.get({ col: 2, row: 0 })).toBeNull();
  });
});
