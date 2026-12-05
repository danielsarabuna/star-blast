import { IGameSession } from '../../application/ports/IGameSessionPorts';
import { TurnResolver } from '../../application/TurnResolver';
import { AppEventMap } from '../../common/events/AppEventMap';
import { IEventBus } from '../../common/events/IEventBus';
import { BoosterRegistry } from '../../domain/boosters/BoosterRegistry';
import { IRandom } from '../../domain/ports/IRandom';
import { IBoardInitializer } from '../../domain/services/BoardInitializer';
import { ColumnGravityResolver } from '../../domain/services/ColumnGravityResolver';
import { IDeadlockDetector } from '../../domain/services/DeadlockDetector';
import { FloodFillMatchFinder } from '../../domain/services/FloodFillMatchFinder';
import { IShuffleStrategy } from '../../domain/services/IShuffleStrategy';
import { QuadraticBlastScoreCalculator } from '../../domain/services/QuadraticBlastScoreCalculator';
import { ChainReactionResolver } from '../../domain/supertiles/ChainReactionResolver';
import { SuperTileEffectRegistry } from '../../domain/supertiles/SuperTileEffectRegistry';
import { ThresholdSuperTilePolicy } from '../../domain/supertiles/ThresholdSuperTilePolicy';
import { createToken } from './ServiceToken';

export const TOKENS = {
  EventBus: createToken<IEventBus<AppEventMap>>('EventBus'),
  Random: createToken<IRandom>('Random'),
  MatchFinder: createToken<FloodFillMatchFinder>('MatchFinder'),
  ScoreCalculator: createToken<QuadraticBlastScoreCalculator>('ScoreCalculator'),
  GravityResolver: createToken<ColumnGravityResolver>('GravityResolver'),
  SuperTileSpawnPolicy: createToken<ThresholdSuperTilePolicy>('SuperTileSpawnPolicy'),
  SuperTileEffectRegistry: createToken<SuperTileEffectRegistry>('SuperTileEffectRegistry'),
  ChainReactionResolver: createToken<ChainReactionResolver>('ChainReactionResolver'),
  DeadlockDetector: createToken<IDeadlockDetector>('DeadlockDetector'),
  ShuffleStrategy: createToken<IShuffleStrategy>('ShuffleStrategy'),
  BoosterRegistry: createToken<BoosterRegistry>('BoosterRegistry'),
  BoardInitializer: createToken<IBoardInitializer>('BoardInitializer'),
  TurnResolver: createToken<TurnResolver>('TurnResolver'),
  GameSession: createToken<IGameSession>('GameSession'),
};
