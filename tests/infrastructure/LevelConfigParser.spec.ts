import { describe, expect, it } from 'vitest';
import level1ConfigRaw from '../../assets/resources/config/level_1.json';
import { BoosterType } from '../../assets/scripts/common/types/BoosterTypes';
import { TileColor } from '../../assets/scripts/common/types/TileTypes';
import { parseLevelConfig } from '../../assets/scripts/infrastructure/config/LevelConfigParser';

describe('parseLevelConfig', () => {
  it('parses the production level_1.json asset accurately', () => {
    const config = parseLevelConfig(level1ConfigRaw);

    expect(config.cols).toBe(9);
    expect(config.rows).toBe(9);
    expect(config.colors).toEqual([
      TileColor.Blue,
      TileColor.Green,
      TileColor.Purple,
      TileColor.Red,
      TileColor.Yellow,
    ]);
    expect(config.maxMoves).toBe(37);
    expect(config.targetScore).toBe(500);
    expect(config.maxShuffles).toBe(3);
    expect(config.initialBoosters).toEqual({
      [BoosterType.Teleport]: 5,
      [BoosterType.Bomb]: 3,
    });
    expect(config.scoring).toEqual({
      groupBasePoints: 2,
      blastTilePoints: 3,
      chainBonusPoints: 10,
    });
  });

  it('rejects malformed or out-of-range level configs with descriptive errors', () => {
    expect(() => parseLevelConfig(null)).toThrow('root must be a JSON object');
    expect(() => parseLevelConfig({ ...level1ConfigRaw, cols: 1 })).toThrow(
      '"cols" must be an integer >= 2'
    );
    expect(() => parseLevelConfig({ ...level1ConfigRaw, colors: [] })).toThrow(
      '"colors" must be a non-empty array'
    );
    expect(() =>
      parseLevelConfig({ ...level1ConfigRaw, colors: ['orange'] })
    ).toThrow('unknown tile color "orange"');
    expect(() =>
      parseLevelConfig({
        ...level1ConfigRaw,
        superTileThresholds: {
          rocketMin: 7,
          radiusBombMin: 5,
          fullBoardMin: 9,
        },
      })
    ).toThrow('"radiusBombMin" must be an integer >= 7');
  });
});
