import { SuperTileType } from '../../common/types/TileTypes';
import { ColumnClearEffect } from './ColumnClearEffect';
import { FullBoardClearEffect } from './FullBoardClearEffect';
import { ISuperTileEffect } from './ISuperTileEffect';
import { RadiusClearEffect } from './RadiusClearEffect';
import { RowClearEffect } from './RowClearEffect';

export class SuperTileEffectRegistry {
  private readonly effects = new Map<SuperTileType, ISuperTileEffect>();

  public static createDefault(): SuperTileEffectRegistry {
    const registry = new SuperTileEffectRegistry();
    registry.register(new RowClearEffect());
    registry.register(new ColumnClearEffect());
    registry.register(new RadiusClearEffect());
    registry.register(new FullBoardClearEffect());
    return registry;
  }

  public register(effect: ISuperTileEffect): void {
    this.effects.set(effect.superType, effect);
  }

  public get(superType: SuperTileType): ISuperTileEffect {
    const effect = this.effects.get(superType);
    if (!effect) {
      throw new Error(`No ISuperTileEffect registered for SuperTileType: ${superType}`);
    }
    return effect;
  }
}
