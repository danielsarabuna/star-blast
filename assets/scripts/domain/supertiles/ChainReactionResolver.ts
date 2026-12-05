import { BlastWave } from '../../common/events/ResolutionStep';
import { coordKey, GridCoord } from '../../common/types/GridCoord';
import { LevelConfig } from '../../common/types/LevelConfig';
import { SuperTileType, TileId, TileKind } from '../../common/types/TileTypes';
import { BoardGrid } from '../model/BoardGrid';
import { collectCoordsInRadius } from './RadiusClearEffect';
import { SuperTileEffectRegistry } from './SuperTileEffectRegistry';

export interface ChainReactionResult {
  readonly waves: BlastWave[];
  readonly totalClearedCount: number;
  readonly chainDetonationsCount: number;
}

interface PendingTrigger {
  readonly waveIndex: number;
  readonly coord: GridCoord;
  readonly triggerType: SuperTileType | 'booster_bomb';
}

export class ChainReactionResolver {
  constructor(private readonly effectRegistry: SuperTileEffectRegistry) {}

  public resolveSuperTile(
    grid: BoardGrid,
    origin: GridCoord,
    config: LevelConfig
  ): ChainReactionResult {
    const startTile = grid.get(origin);
    if (startTile === null || startTile.kind !== TileKind.Super) {
      return { waves: [], totalClearedCount: 0, chainDetonationsCount: 0 };
    }

    const triggeredSuperCoords = new Set<string>([coordKey(origin)]);
    const queue: PendingTrigger[] = [
      { waveIndex: 0, coord: origin, triggerType: startTile.superType },
    ];
    return this.executeWaves(grid, queue, triggeredSuperCoords, config);
  }

  public resolveBoosterBomb(
    grid: BoardGrid,
    origin: GridCoord,
    config: LevelConfig
  ): ChainReactionResult {
    if (!grid.isInside(origin)) {
      return { waves: [], totalClearedCount: 0, chainDetonationsCount: 0 };
    }

    const triggeredSuperCoords = new Set<string>();
    const queue: PendingTrigger[] = [
      { waveIndex: 0, coord: origin, triggerType: 'booster_bomb' },
    ];
    return this.executeWaves(grid, queue, triggeredSuperCoords, config);
  }

  private executeWaves(
    grid: BoardGrid,
    queue: PendingTrigger[],
    triggeredSuperCoords: Set<string>,
    config: LevelConfig
  ): ChainReactionResult {
    const alreadyCleared = new Set<string>();
    const allClearedCoords: GridCoord[] = [];
    const waves: BlastWave[] = [];
    let chainDetonationsCount = 0;

    let head = 0;
    while (head < queue.length) {
      const current = queue[head];
      head += 1;

      const affectedCoords =
        current.triggerType === 'booster_bomb'
          ? collectCoordsInRadius(grid, current.coord, config.boosterBombRadius)
          : this.effectRegistry
              .get(current.triggerType)
              .getAffectedCoords(grid, current.coord, config);

      const waveClearedTileIds: TileId[] = [];

      for (const coord of affectedCoords) {
        const key = coordKey(coord);
        const tile = grid.get(coord);
        if (tile === null) {
          continue;
        }

        if (tile.kind === TileKind.Super && !triggeredSuperCoords.has(key)) {
          triggeredSuperCoords.add(key);
          chainDetonationsCount += 1;
          queue.push({
            waveIndex: current.waveIndex + 1,
            coord,
            triggerType: tile.superType,
          });
        }

        if (!alreadyCleared.has(key)) {
          alreadyCleared.add(key);
          allClearedCoords.push(coord);
          waveClearedTileIds.push(tile.id);
        }
      }

      waves.push({
        waveIndex: current.waveIndex,
        triggerCoord: current.coord,
        triggerType: current.triggerType,
        clearedTileIds: waveClearedTileIds,
      });
    }

    for (const coord of allClearedCoords) {
      grid.clear(coord);
    }

    return {
      waves,
      totalClearedCount: allClearedCoords.length,
      chainDetonationsCount,
    };
  }
}
