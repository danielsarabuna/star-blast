import { ResolutionStep } from '../common/events/ResolutionStep';
import { BoosterType } from '../common/types/BoosterTypes';
import { GameOutcome } from '../common/types/GameStateTypes';
import { GridCoord } from '../common/types/GridCoord';
import { LevelConfig } from '../common/types/LevelConfig';
import { TileId, TileKind, TileModel } from '../common/types/TileTypes';
import { BoosterRegistry } from '../domain/boosters/BoosterRegistry';
import { BoardGrid } from '../domain/model/BoardGrid';
import { ColumnGravityResolver } from '../domain/services/ColumnGravityResolver';
import { IDeadlockDetector } from '../domain/services/DeadlockDetector';
import { FloodFillMatchFinder } from '../domain/services/FloodFillMatchFinder';
import { IShuffleStrategy } from '../domain/services/IShuffleStrategy';
import { QuadraticBlastScoreCalculator } from '../domain/services/QuadraticBlastScoreCalculator';
import { ChainReactionResolver } from '../domain/supertiles/ChainReactionResolver';
import { ThresholdSuperTilePolicy } from '../domain/supertiles/ThresholdSuperTilePolicy';

export interface TurnResolverDependencies {
  readonly matchFinder: FloodFillMatchFinder;
  readonly scoreCalculator: QuadraticBlastScoreCalculator;
  readonly superTileSpawnPolicy: ThresholdSuperTilePolicy;
  readonly chainReactionResolver: ChainReactionResolver;
  readonly gravityResolver: ColumnGravityResolver;
  readonly deadlockDetector: IDeadlockDetector;
  readonly shuffleStrategy: IShuffleStrategy;
  readonly boosterRegistry: BoosterRegistry;
}

export interface MoveEffectResolution {
  readonly applied: boolean;
  readonly invalidNormalClick: boolean;
  readonly steps: ResolutionStep[];
  readonly scoreDelta: number;
  readonly needsGravity: boolean;
}

export interface PostMoveResolution {
  readonly steps: ResolutionStep[];
  readonly shuffleStep: ResolutionStep | null;
  readonly shufflesIncrement: number;
  readonly outcome: GameOutcome;
}

export class TurnResolver {
  constructor(private readonly deps: TurnResolverDependencies) {}

  public resolveNormalClick(
    grid: BoardGrid,
    coord: GridCoord,
    config: LevelConfig
  ): MoveEffectResolution {
    const group = this.deps.matchFinder.findGroup(grid, coord);
    if (group.length < config.minGroupSize) {
      return {
        applied: false,
        invalidNormalClick: true,
        steps: [],
        scoreDelta: 0,
        needsGravity: false,
      };
    }

    const tileIds: TileId[] = [];
    for (const cell of group) {
      const removed = grid.clear(cell);
      if (removed !== null) {
        tileIds.push(removed.id);
      }
    }

    const scoreDelta = this.deps.scoreCalculator.calculateGroupScore(
      group.length,
      config.scoring
    );
    const steps: ResolutionStep[] = [
      {
        type: 'group_blasted',
        origin: coord,
        tileIds,
        scoreDelta,
      },
    ];

    const superType = this.deps.superTileSpawnPolicy.determineSuperTile(
      group,
      config
    );
    if (superType !== null) {
      const superTile: TileModel = {
        id: grid.allocateTileId(),
        kind: TileKind.Super,
        superType,
      };
      grid.set(coord, superTile);
      steps.push({ type: 'super_tile_spawned', coord, tile: superTile });
    }

    return {
      applied: true,
      invalidNormalClick: false,
      steps,
      scoreDelta,
      needsGravity: true,
    };
  }

  public resolveSuperTileClick(
    grid: BoardGrid,
    coord: GridCoord,
    config: LevelConfig
  ): MoveEffectResolution {
    const reaction = this.deps.chainReactionResolver.resolveSuperTile(
      grid,
      coord,
      config
    );
    if (reaction.totalClearedCount === 0) {
      return {
        applied: false,
        invalidNormalClick: false,
        steps: [],
        scoreDelta: 0,
        needsGravity: false,
      };
    }

    const scoreDelta = this.deps.scoreCalculator.calculateBlastScore(
      reaction.totalClearedCount,
      reaction.chainDetonationsCount,
      config.scoring
    );

    return {
      applied: true,
      invalidNormalClick: false,
      steps: [{ type: 'blast_waves', waves: reaction.waves, scoreDelta }],
      scoreDelta,
      needsGravity: true,
    };
  }

  public getRequiredBoosterTargets(type: BoosterType): 1 | 2 {
    return this.deps.boosterRegistry.get(type).requiredTargets;
  }

  public resolveBooster(
    grid: BoardGrid,
    type: BoosterType,
    targets: readonly GridCoord[],
    config: LevelConfig
  ): MoveEffectResolution {
    const execution = this.deps.boosterRegistry
      .get(type)
      .execute(grid, targets, config);
    return {
      applied: execution.applied,
      invalidNormalClick: false,
      steps: execution.steps.slice(),
      scoreDelta: execution.scoreDelta,
      needsGravity: execution.needsGravity,
    };
  }

  public resolvePostMove(
    grid: BoardGrid,
    config: LevelConfig,
    needsGravity: boolean,
    score: number,
    movesLeft: number,
    shufflesUsed: number
  ): PostMoveResolution {
    const steps: ResolutionStep[] = [];

    if (needsGravity) {
      const gravity = this.deps.gravityResolver.applyGravityAndRefill(
        grid,
        config.colors
      );
      if (gravity.moves.length > 0) {
        steps.push({ type: 'gravity_applied', moves: gravity.moves });
      }
      if (gravity.spawns.length > 0) {
        steps.push({ type: 'tiles_refilled', spawns: gravity.spawns });
      }
    }

    if (score >= config.targetScore) {
      return {
        steps,
        shuffleStep: null,
        shufflesIncrement: 0,
        outcome: { status: 'won' },
      };
    }

    if (movesLeft <= 0) {
      return {
        steps,
        shuffleStep: null,
        shufflesIncrement: 0,
        outcome: { status: 'lost', reason: 'out_of_moves' },
      };
    }

    if (!this.deps.deadlockDetector.isDeadlock(grid, config.minGroupSize)) {
      return {
        steps,
        shuffleStep: null,
        shufflesIncrement: 0,
        outcome: { status: 'ongoing' },
      };
    }

    if (shufflesUsed >= config.maxShuffles) {
      return {
        steps,
        shuffleStep: null,
        shufflesIncrement: 0,
        outcome: { status: 'lost', reason: 'deadlock_after_max_shuffles' },
      };
    }

    const nextShuffleNumber = shufflesUsed + 1;
    const shuffleMoves = this.deps.shuffleStrategy.shuffle(
      grid,
      config.minGroupSize
    );
    const shuffleStep: ResolutionStep = {
      type: 'board_shuffled',
      shuffleNumber: nextShuffleNumber,
      maxShuffles: config.maxShuffles,
      moves: shuffleMoves,
    };
    const stillDeadlocked = this.deps.deadlockDetector.isDeadlock(
      grid,
      config.minGroupSize
    );

    return {
      steps,
      shuffleStep,
      shufflesIncrement: 1,
      outcome: stillDeadlocked
        ? { status: 'lost', reason: 'deadlock_after_max_shuffles' }
        : { status: 'ongoing' },
    };
  }
}
