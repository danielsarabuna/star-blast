import { GameSessionController } from '../../application/GameSessionController';
import { TurnResolver } from '../../application/TurnResolver';
import { AppEventMap } from '../../common/events/AppEventMap';
import { LevelConfig } from '../../common/types/LevelConfig';
import { BoosterRegistry } from '../../domain/boosters/BoosterRegistry';
import { BoardInitializer } from '../../domain/services/BoardInitializer';
import { ColumnGravityResolver } from '../../domain/services/ColumnGravityResolver';
import { DeadlockDetector } from '../../domain/services/DeadlockDetector';
import { FloodFillMatchFinder } from '../../domain/services/FloodFillMatchFinder';
import { QuadraticBlastScoreCalculator } from '../../domain/services/QuadraticBlastScoreCalculator';
import { SmartShuffleStrategy } from '../../domain/services/SmartShuffleStrategy';
import { ChainReactionResolver } from '../../domain/supertiles/ChainReactionResolver';
import { SuperTileEffectRegistry } from '../../domain/supertiles/SuperTileEffectRegistry';
import { ThresholdSuperTilePolicy } from '../../domain/supertiles/ThresholdSuperTilePolicy';
import { IServiceScope } from '../../infrastructure/di/IContainer';
import { Lifetime } from '../../infrastructure/di/Lifetime';
import { ServiceContainer } from '../../infrastructure/di/ServiceContainer';
import { TOKENS } from '../../infrastructure/di/Tokens';
import { TypedEventBus } from '../../infrastructure/events/TypedEventBus';
import { SystemRandom } from '../../infrastructure/random/SystemRandom';

export class GameCompositionRoot {
  public static createRootScope(): IServiceScope {
    const root = new ServiceContainer();

    root
      .register(
        TOKENS.EventBus,
        () => new TypedEventBus<AppEventMap>(),
        Lifetime.Singleton
      )
      .register(TOKENS.Random, () => new SystemRandom(), Lifetime.Singleton)
      .register(
        TOKENS.MatchFinder,
        () => new FloodFillMatchFinder(),
        Lifetime.Singleton
      )
      .register(
        TOKENS.ScoreCalculator,
        () => new QuadraticBlastScoreCalculator(),
        Lifetime.Singleton
      )
      .register(
        TOKENS.GravityResolver,
        (c) => new ColumnGravityResolver(c.resolve(TOKENS.Random)),
        Lifetime.Singleton
      )
      .register(
        TOKENS.SuperTileSpawnPolicy,
        (c) => new ThresholdSuperTilePolicy(c.resolve(TOKENS.Random)),
        Lifetime.Singleton
      )
      .register(
        TOKENS.SuperTileEffectRegistry,
        () => SuperTileEffectRegistry.createDefault(),
        Lifetime.Singleton
      )
      .register(
        TOKENS.ChainReactionResolver,
        (c) =>
          new ChainReactionResolver(c.resolve(TOKENS.SuperTileEffectRegistry)),
        Lifetime.Singleton
      )
      .register(
        TOKENS.DeadlockDetector,
        (c) => new DeadlockDetector(c.resolve(TOKENS.MatchFinder)),
        Lifetime.Singleton
      )
      .register(
        TOKENS.ShuffleStrategy,
        (c) =>
          new SmartShuffleStrategy(
            c.resolve(TOKENS.Random),
            c.resolve(TOKENS.MatchFinder)
          ),
        Lifetime.Singleton
      )
      .register(
        TOKENS.BoosterRegistry,
        (c) =>
          BoosterRegistry.createDefault(
            c.resolve(TOKENS.ChainReactionResolver),
            c.resolve(TOKENS.ScoreCalculator)
          ),
        Lifetime.Singleton
      )
      .register(
        TOKENS.BoardInitializer,
        (c) =>
          new BoardInitializer(
            c.resolve(TOKENS.Random),
            c.resolve(TOKENS.DeadlockDetector),
            c.resolve(TOKENS.ShuffleStrategy)
          ),
        Lifetime.Singleton
      )
      .register(
        TOKENS.TurnResolver,
        (c) =>
          new TurnResolver({
            matchFinder: c.resolve(TOKENS.MatchFinder),
            scoreCalculator: c.resolve(TOKENS.ScoreCalculator),
            superTileSpawnPolicy: c.resolve(TOKENS.SuperTileSpawnPolicy),
            chainReactionResolver: c.resolve(TOKENS.ChainReactionResolver),
            gravityResolver: c.resolve(TOKENS.GravityResolver),
            deadlockDetector: c.resolve(TOKENS.DeadlockDetector),
            shuffleStrategy: c.resolve(TOKENS.ShuffleStrategy),
            boosterRegistry: c.resolve(TOKENS.BoosterRegistry),
          }),
        Lifetime.Singleton
      );

    return root;
  }

  public static createLevelScope(
    root: IServiceScope,
    config: LevelConfig
  ): IServiceScope {
    return root.createChildScope((level) => {
      level.register(
        TOKENS.GameSession,
        (c) =>
          new GameSessionController(
            config,
            c.resolve(TOKENS.BoardInitializer),
            c.resolve(TOKENS.TurnResolver),
            c.resolve(TOKENS.EventBus)
          ),
        Lifetime.Scoped
      );
    });
  }
}
