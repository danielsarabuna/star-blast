import { BoosterType } from '../../common/types/BoosterTypes';
import { QuadraticBlastScoreCalculator } from '../services/QuadraticBlastScoreCalculator';
import { ChainReactionResolver } from '../supertiles/ChainReactionResolver';
import { BombBoosterStrategy } from './BombBoosterStrategy';
import { IBoosterStrategy } from './IBoosterStrategy';
import { TeleportBoosterStrategy } from './TeleportBoosterStrategy';

export class BoosterRegistry {
  private readonly strategies = new Map<BoosterType, IBoosterStrategy>();

  public static createDefault(
    chainReactionResolver: ChainReactionResolver,
    scoreCalculator: QuadraticBlastScoreCalculator
  ): BoosterRegistry {
    const registry = new BoosterRegistry();
    registry.register(new BombBoosterStrategy(chainReactionResolver, scoreCalculator));
    registry.register(new TeleportBoosterStrategy());
    return registry;
  }

  public register(strategy: IBoosterStrategy): void {
    this.strategies.set(strategy.boosterType, strategy);
  }

  public get(type: BoosterType): IBoosterStrategy {
    const strategy = this.strategies.get(type);
    if (!strategy) {
      throw new Error(`No IBoosterStrategy registered for BoosterType: ${type}`);
    }
    return strategy;
  }
}
