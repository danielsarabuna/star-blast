import { GameSessionController } from '../../assets/scripts/application/GameSessionController';
import {
  TurnResolver,
  TurnResolverDependencies,
} from '../../assets/scripts/application/TurnResolver';
import { AppEventMap } from '../../assets/scripts/common/events/AppEventMap';
import { LevelConfig } from '../../assets/scripts/common/types/LevelConfig';
import {
  SuperTileType,
  TileColor,
  TileKind,
  TileModel,
} from '../../assets/scripts/common/types/TileTypes';
import { BoosterRegistry } from '../../assets/scripts/domain/boosters/BoosterRegistry';
import { BoardGrid } from '../../assets/scripts/domain/model/BoardGrid';
import {
  BoardInitializer,
  IBoardInitializer,
} from '../../assets/scripts/domain/services/BoardInitializer';
import { ColumnGravityResolver } from '../../assets/scripts/domain/services/ColumnGravityResolver';
import { DeadlockDetector } from '../../assets/scripts/domain/services/DeadlockDetector';
import { FloodFillMatchFinder } from '../../assets/scripts/domain/services/FloodFillMatchFinder';
import { QuadraticBlastScoreCalculator } from '../../assets/scripts/domain/services/QuadraticBlastScoreCalculator';
import { SmartShuffleStrategy } from '../../assets/scripts/domain/services/SmartShuffleStrategy';
import { ChainReactionResolver } from '../../assets/scripts/domain/supertiles/ChainReactionResolver';
import { SuperTileEffectRegistry } from '../../assets/scripts/domain/supertiles/SuperTileEffectRegistry';
import { ThresholdSuperTilePolicy } from '../../assets/scripts/domain/supertiles/ThresholdSuperTilePolicy';
import level1ConfigRaw from '../../assets/resources/config/level_1.json';
import { parseLevelConfig } from '../../assets/scripts/infrastructure/config/LevelConfigParser';
import { TypedEventBus } from '../../assets/scripts/infrastructure/events/TypedEventBus';
import { Mulberry32Random } from './Mulberry32Random';

const DEFAULT_TEST_CONFIG: LevelConfig = parseLevelConfig(level1ConfigRaw);

const CHAR_TO_COLOR: Record<string, TileColor> = {
  B: TileColor.Blue,
  G: TileColor.Green,
  P: TileColor.Purple,
  R: TileColor.Red,
  Y: TileColor.Yellow,
};

const CHAR_TO_SUPER: Record<string, SuperTileType> = {
  H: SuperTileType.RowRocket,
  V: SuperTileType.ColRocket,
  O: SuperTileType.RadiusBomb,
  M: SuperTileType.FullBoardBomb,
};

export interface TestSessionOptions {
  readonly rowsTopToBottom?: string[];
  readonly config?: Partial<LevelConfig>;
  readonly seed?: number;
  readonly turnDeps?: Partial<TurnResolverDependencies>;
}

export function assertDefined<T>(
  value: T | null | undefined,
  message = 'Expected value to be defined'
): asserts value is T {
  if (value === null || value === undefined) {
    throw new Error(message);
  }
}

export function populateGridFromStrings(
  grid: BoardGrid,
  rowsTopToBottom: readonly string[]
): void {
  const rows = rowsTopToBottom.length;
  const cols = rowsTopToBottom[0].replace(/\s+/g, '').length;

  for (let visualRow = 0; visualRow < rows; visualRow++) {
    const clean = rowsTopToBottom[visualRow].replace(/\s+/g, '');
    const row = rows - 1 - visualRow;
    for (let col = 0; col < cols; col++) {
      const ch = clean[col];
      if (ch === '.') {
        grid.set({ col, row }, null);
        continue;
      }
      let tile: TileModel;
      if (CHAR_TO_COLOR[ch]) {
        tile = {
          id: grid.allocateTileId(),
          kind: TileKind.Normal,
          color: CHAR_TO_COLOR[ch],
        };
      } else if (CHAR_TO_SUPER[ch]) {
        tile = {
          id: grid.allocateTileId(),
          kind: TileKind.Super,
          superType: CHAR_TO_SUPER[ch],
        };
      } else {
        throw new Error(`Unknown board symbol: "${ch}"`);
      }
      grid.set({ col, row }, tile);
    }
  }
}

export function buildGridFromStrings(rowsTopToBottom: readonly string[]): BoardGrid {
  const rows = rowsTopToBottom.length;
  const cols = rowsTopToBottom[0].replace(/\s+/g, '').length;
  const grid = new BoardGrid(cols, rows);
  populateGridFromStrings(grid, rowsTopToBottom);
  return grid;
}

export function createTestConfig(overrides: Partial<LevelConfig> = {}): LevelConfig {
  return {
    ...DEFAULT_TEST_CONFIG,
    ...overrides,
  };
}

export function createTestSession(options: TestSessionOptions = {}): {
  controller: GameSessionController;
  bus: TypedEventBus<AppEventMap>;
} {
  const presetRows = options.rowsTopToBottom;
  const dimensions = presetRows
    ? {
        cols: presetRows[0].replace(/\s+/g, '').length,
        rows: presetRows.length,
      }
    : {};
  const config = createTestConfig({
    ...dimensions,
    ...options.config,
  });
  const random = new Mulberry32Random(options.seed ?? 1337);
  const matchFinder = new FloodFillMatchFinder();
  const scoreCalculator = new QuadraticBlastScoreCalculator();
  const deadlockDetector = new DeadlockDetector(matchFinder);
  const shuffleStrategy = new SmartShuffleStrategy(random, matchFinder);
  const effectRegistry = SuperTileEffectRegistry.createDefault();
  const chainReactionResolver = new ChainReactionResolver(effectRegistry);
  const boosterRegistry = BoosterRegistry.createDefault(
    chainReactionResolver,
    scoreCalculator
  );
  const bus = new TypedEventBus<AppEventMap>();

  const turnResolver = new TurnResolver({
    matchFinder,
    scoreCalculator,
    superTileSpawnPolicy: new ThresholdSuperTilePolicy(random),
    chainReactionResolver,
    gravityResolver: new ColumnGravityResolver(random),
    deadlockDetector,
    shuffleStrategy,
    boosterRegistry,
    ...options.turnDeps,
  });

  const boardInitializer: IBoardInitializer = presetRows
    ? {
        initialize: (grid) => populateGridFromStrings(grid, presetRows),
      }
    : new BoardInitializer(random, deadlockDetector, shuffleStrategy);

  const controller = new GameSessionController(
    config,
    boardInitializer,
    turnResolver,
    bus
  );
  controller.startLevel();

  return { controller, bus };
}
