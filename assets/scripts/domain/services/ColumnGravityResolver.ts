import { TileFallMove, TileSpawnInfo } from '../../common/events/ResolutionStep';
import { TileColor, TileKind, TileModel } from '../../common/types/TileTypes';
import { BoardGrid } from '../model/BoardGrid';
import { IRandom } from '../ports/IRandom';

export interface GravityResult {
  readonly moves: TileFallMove[];
  readonly spawns: TileSpawnInfo[];
}

export class ColumnGravityResolver {
  constructor(private readonly random: IRandom) {}

  public applyGravityAndRefill(
    grid: BoardGrid,
    colors: readonly TileColor[]
  ): GravityResult {
    const moves: TileFallMove[] = [];
    const spawns: TileSpawnInfo[] = [];

    for (let col = 0; col < grid.cols; col++) {
      let writeRow = 0;

      for (let row = 0; row < grid.rows; row++) {
        const tile = grid.get({ col, row });
        if (tile !== null) {
          if (row !== writeRow) {
            grid.set({ col, row: writeRow }, tile);
            grid.clear({ col, row });
            moves.push({
              tileId: tile.id,
              from: { col, row },
              to: { col, row: writeRow },
            });
          }
          writeRow += 1;
        }
      }

      let spawnOrder = 0;
      for (let row = writeRow; row < grid.rows; row++) {
        const colorIndex = this.random.nextInt(0, colors.length);
        const tile: TileModel = {
          id: grid.allocateTileId(),
          kind: TileKind.Normal,
          color: colors[colorIndex],
        };
        grid.set({ col, row }, tile);
        spawns.push({
          tile,
          to: { col, row },
          spawnOrderInColumn: spawnOrder,
        });
        spawnOrder += 1;
      }
    }

    return { moves, spawns };
  }
}
