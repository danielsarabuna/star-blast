import { BoosterType } from '../../common/types/BoosterTypes';
import { LevelConfig } from '../../common/types/LevelConfig';
import { TileColor } from '../../common/types/TileTypes';

const VALID_COLORS: ReadonlySet<string> = new Set<string>([
  TileColor.Blue,
  TileColor.Green,
  TileColor.Purple,
  TileColor.Red,
  TileColor.Yellow,
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function expectRecord(
  source: Record<string, unknown>,
  field: string
): Record<string, unknown> {
  const value = source[field];
  if (!isRecord(value)) {
    throw new Error(`Invalid level config: "${field}" must be an object`);
  }
  return value;
}

function expectInt(
  source: Record<string, unknown>,
  field: string,
  min: number
): number {
  const value = source[field];
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min) {
    throw new Error(
      `Invalid level config: "${field}" must be an integer >= ${min}`
    );
  }
  return value;
}

function isTileColor(value: string): value is TileColor {
  return VALID_COLORS.has(value);
}

function expectColors(source: Record<string, unknown>): TileColor[] {
  const value = source.colors;
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error('Invalid level config: "colors" must be a non-empty array');
  }

  const seen = new Set<TileColor>();
  const colors: TileColor[] = [];
  for (const item of value) {
    if (typeof item !== 'string' || !isTileColor(item)) {
      throw new Error(`Invalid level config: unknown tile color "${String(item)}"`);
    }
    if (!seen.has(item)) {
      seen.add(item);
      colors.push(item);
    }
  }
  return colors;
}

export function parseLevelConfig(raw: unknown): LevelConfig {
  if (!isRecord(raw)) {
    throw new Error('Invalid level config: root must be a JSON object');
  }

  const thresholds = expectRecord(raw, 'superTileThresholds');
  const boosters = expectRecord(raw, 'initialBoosters');
  const scoring = expectRecord(raw, 'scoring');

  const rocketMin = expectInt(thresholds, 'rocketMin', 2);
  const radiusBombMin = expectInt(thresholds, 'radiusBombMin', rocketMin);
  const fullBoardMin = expectInt(thresholds, 'fullBoardMin', radiusBombMin);

  return {
    cols: expectInt(raw, 'cols', 2),
    rows: expectInt(raw, 'rows', 2),
    colors: expectColors(raw),
    minGroupSize: expectInt(raw, 'minGroupSize', 2),
    maxMoves: expectInt(raw, 'maxMoves', 1),
    targetScore: expectInt(raw, 'targetScore', 1),
    maxShuffles: expectInt(raw, 'maxShuffles', 0),
    superTileThresholds: {
      rocketMin,
      radiusBombMin,
      fullBoardMin,
    },
    superBombRadius: expectInt(raw, 'superBombRadius', 1),
    boosterBombRadius: expectInt(raw, 'boosterBombRadius', 1),
    initialBoosters: {
      [BoosterType.Teleport]: expectInt(boosters, BoosterType.Teleport, 0),
      [BoosterType.Bomb]: expectInt(boosters, BoosterType.Bomb, 0),
    },
    scoring: {
      groupBasePoints: expectInt(scoring, 'groupBasePoints', 1),
      blastTilePoints: expectInt(scoring, 'blastTilePoints', 1),
      chainBonusPoints: expectInt(scoring, 'chainBonusPoints', 0),
    },
  };
}
