import {
  BlastWave,
  ResolutionStep,
  TileFallMove,
  TileSpawnInfo,
  TurnResult,
} from '../../common/events/ResolutionStep';
import { assertNever } from '../../common/types/AssertNever';
import { BoosterSnapshot } from '../../common/types/BoosterTypes';
import { GameOutcome, MatchProgress } from '../../common/types/GameStateTypes';
import { GridCoord } from '../../common/types/GridCoord';
import { SuperTileType, TileId, TileModel } from '../../common/types/TileTypes';
import {
  AbortToken,
  delaySeconds,
  runTween,
  stopTweensOnTarget,
} from '../common/AbortToken';
import { SpriteCatalog } from '../common/SpriteCatalog';
import { VfxController } from '../vfx/VfxController';
import { BoardCoordinateMapper } from './BoardCoordinateMapper';
import { TileView } from './TileView';

const ANIM = {
  groupStaggerSec: 0.018,
  waveStaggerSec: 0.09,
  maxWaveTileStaggerSec: 0.16,
  columnDropStaggerSec: 0.012,
  spawnRowStaggerSec: 0.025,
  dropBaseMs: 90,
  refillBaseMs: 95,
  dropSqrtFactorMs: 38,
  finishDelaySec: 0.18,
  shuffleIntroDelaySec: 0.15,
};

export interface ActiveTileEntry {
  readonly view: TileView;
  coord: GridCoord;
  readonly model: TileModel;
}

export interface BoardAnimationCallbacks {
  readonly boardShakeTarget: cc.Node;
  readonly boardRestPos: { readonly x: number; readonly y: number };
  readonly mapper: BoardCoordinateMapper;
  readonly catalog: SpriteCatalog;
  readonly vfx: VfxController;
  readonly activeTiles: Map<TileId, ActiveTileEntry>;
  spawnTileView(tile: TileModel, coord: GridCoord): ActiveTileEntry;
  releaseTileView(tileId: TileId): void;
  onProgressStep(
    score: number,
    targetScore: number,
    movesLeft: number,
    boosters: BoosterSnapshot
  ): void;
  onShuffleBanner(shuffleNumber: number, maxShuffles: number): void;
  onGameFinished(
    outcome: Exclude<GameOutcome, { status: 'ongoing' }>,
    finalProgress: MatchProgress
  ): void;
}

export class BoardAnimationSequencer {
  public async playTurn(
    result: TurnResult,
    callbacks: BoardAnimationCallbacks,
    token: AbortToken
  ): Promise<void> {
    const steps = result.steps;
    let i = 0;

    while (i < steps.length) {
      if (token.isAborted) {
        return;
      }

      const step = steps[i];
      const nextStep = i + 1 < steps.length ? steps[i + 1] : null;

      if (
        step.type === 'gravity_applied' &&
        nextStep !== null &&
        nextStep.type === 'tiles_refilled'
      ) {
        await Promise.all([
          this.playGravity(step.moves, callbacks, token),
          this.playRefill(nextStep.spawns, callbacks, token),
        ]);
        i += 2;
        continue;
      }

      await this.playSingleStep(step, result.finalProgress, callbacks, token);
      i += 1;
    }
  }

  private async playSingleStep(
    step: ResolutionStep,
    finalProgress: MatchProgress,
    cb: BoardAnimationCallbacks,
    token: AbortToken
  ): Promise<void> {
    switch (step.type) {
      case 'group_blasted':
        await this.playGroupBlast(step.origin, step.tileIds, step.scoreDelta, cb, token);
        return;
      case 'super_tile_spawned':
        await this.playSuperTileSpawn(step.coord, step.tile, cb, token);
        return;
      case 'blast_waves':
        await this.playBlastWaves(step.waves, step.scoreDelta, cb, token);
        return;
      case 'tiles_swapped':
        await this.playTilesSwap(step.a, step.b, step.tileAId, step.tileBId, cb, token);
        return;
      case 'gravity_applied':
        await this.playGravity(step.moves, cb, token);
        return;
      case 'tiles_refilled':
        await this.playRefill(step.spawns, cb, token);
        return;
      case 'progress_updated':
        cb.onProgressStep(
          step.score,
          step.targetScore,
          step.movesLeft,
          step.boosters
        );
        return;
      case 'board_shuffled':
        await this.playBoardShuffle(
          step.shuffleNumber,
          step.maxShuffles,
          step.moves,
          cb,
          token
        );
        return;
      case 'game_finished':
        await delaySeconds(ANIM.finishDelaySec, token);
        if (!token.isAborted) {
          cb.onGameFinished(step.outcome, finalProgress);
        }
        return;
      default:
        assertNever(step);
    }
  }

  private async playGroupBlast(
    origin: GridCoord,
    tileIds: readonly TileId[],
    scoreDelta: number,
    cb: BoardAnimationCallbacks,
    token: AbortToken
  ): Promise<void> {
    cb.vfx.playFloatingScore(
      cb.mapper.gridToLocal(origin.col, origin.row),
      scoreDelta,
      token
    );

    const tasks = tileIds.map((tileId, idx) =>
      this.animateTilePop(
        tileId,
        origin,
        (idx % 2 === 0 ? 1 : -1) * 12,
        5,
        cb,
        token
      )
    );
    await Promise.all(tasks);
  }

  private async animateTilePop(
    tileId: TileId,
    origin: GridCoord,
    angle: number,
    droplets: number,
    cb: BoardAnimationCallbacks,
    token: AbortToken
  ): Promise<void> {
    const entry = cb.activeTiles.get(tileId);
    if (!entry) {
      return;
    }

    const dist =
      Math.abs(entry.coord.col - origin.col) + Math.abs(entry.coord.row - origin.row);
    const stagger = Math.min(ANIM.maxWaveTileStaggerSec, dist * ANIM.groupStaggerSec);
    if (stagger > 0) {
      await delaySeconds(stagger, token);
    }
    if (token.isAborted) {
      return;
    }

    const pos = cb.mapper.gridToLocal(entry.coord.col, entry.coord.row);
    cb.vfx.playTilePopBurst(pos, cb.catalog.getTileBurstColor(entry.model), token, droplets);
    await runTween(
      entry.view.node,
      (t) =>
        t
          .to(0.055, { scale: 1.18 }, { easing: 'quadOut' })
          .to(0.165, { scale: 0, opacity: 0, angle }, { easing: 'backIn' }),
      token
    );
    if (!token.isAborted) {
      cb.releaseTileView(tileId);
    }
  }

  private async playSuperTileSpawn(
    coord: GridCoord,
    tile: TileModel,
    cb: BoardAnimationCallbacks,
    token: AbortToken
  ): Promise<void> {
    const entry = cb.spawnTileView(tile, coord);
    const pos = cb.mapper.gridToLocal(coord.col, coord.row);
    entry.view.node.setPosition(pos.x, pos.y);
    entry.view.node.zIndex = cb.mapper.getZIndex(coord.row);
    entry.view.node.setScale(0.2);

    cb.vfx.playSuperSpawnFlash(pos, token);

    await runTween(
      entry.view.node,
      (t) =>
        t
          .to(0.14, { scale: 1.24 }, { easing: 'backOut' })
          .to(0.08, { scale: 1.0 }, { easing: 'sineOut' }),
      token
    );
  }

  private async playBlastWaves(
    waves: readonly BlastWave[],
    scoreDelta: number,
    cb: BoardAnimationCallbacks,
    token: AbortToken
  ): Promise<void> {
    if (waves.length === 0) {
      return;
    }

    const firstPos = cb.mapper.gridToLocal(
      waves[0].triggerCoord.col,
      waves[0].triggerCoord.row
    );
    cb.vfx.playFloatingScore(firstPos, scoreDelta, token);

    const grouped = new Map<number, BlastWave[]>();
    let maxWaveIndex = 0;
    for (const wave of waves) {
      if (wave.waveIndex > maxWaveIndex) {
        maxWaveIndex = wave.waveIndex;
      }
      const list = grouped.get(wave.waveIndex);
      if (list) {
        list.push(wave);
      } else {
        grouped.set(wave.waveIndex, [wave]);
      }
    }

    const wavePromises: Array<Promise<void>> = [];
    for (let waveIdx = 0; waveIdx <= maxWaveIndex; waveIdx++) {
      const waveList = grouped.get(waveIdx);
      if (!waveList) {
        continue;
      }
      const waveDelay = waveIdx * ANIM.waveStaggerSec;
      wavePromises.push(
        (async () => {
          if (waveDelay > 0) {
            await delaySeconds(waveDelay, token);
          }
          if (!token.isAborted) {
            await Promise.all(waveList.map((w) => this.playSingleWave(w, cb, token)));
          }
        })()
      );
    }

    await Promise.all(wavePromises);
  }

  private async playSingleWave(
    wave: BlastWave,
    cb: BoardAnimationCallbacks,
    token: AbortToken
  ): Promise<void> {
    const triggerPos = cb.mapper.gridToLocal(
      wave.triggerCoord.col,
      wave.triggerCoord.row
    );
    const boardW = cb.mapper.getBoardPixelWidth();
    const boardH = cb.mapper.getBoardPixelHeight();

    this.triggerWaveVfxAndShake(wave.triggerType, triggerPos, boardW, boardH, cb, token);

    const dropletsPerTile = wave.clearedTileIds.length > 25 ? 2 : 5;
    await Promise.all(
      wave.clearedTileIds.map((tileId, idx) =>
        this.animateTilePop(
          tileId,
          wave.triggerCoord,
          (idx % 2 === 0 ? 1 : -1) * 18,
          dropletsPerTile,
          cb,
          token
        )
      )
    );
  }

  private triggerWaveVfxAndShake(
    triggerType: BlastWave['triggerType'],
    pos: { x: number; y: number },
    boardW: number,
    boardH: number,
    cb: BoardAnimationCallbacks,
    token: AbortToken
  ): void {
    switch (triggerType) {
      case SuperTileType.RowRocket:
        cb.vfx.playRocketBeam(pos, true, boardW, boardH, token);
        this.playBoardShake(cb.boardShakeTarget, cb.boardRestPos, 6, 0.14, token);
        return;
      case SuperTileType.ColRocket:
        cb.vfx.playRocketBeam(pos, false, boardW, boardH, token);
        this.playBoardShake(cb.boardShakeTarget, cb.boardRestPos, 6, 0.14, token);
        return;
      case SuperTileType.RadiusBomb:
      case 'booster_bomb':
        cb.vfx.playBombShockwave(pos, 260, token);
        this.playBoardShake(cb.boardShakeTarget, cb.boardRestPos, 11, 0.18, token);
        return;
      case SuperTileType.FullBoardBomb:
        cb.vfx.playMegaBombFlash(pos, boardW, boardH, token);
        this.playBoardShake(cb.boardShakeTarget, cb.boardRestPos, 16, 0.28, token);
        return;
      default:
        assertNever(triggerType);
    }
  }

  private async playTilesSwap(
    a: GridCoord,
    b: GridCoord,
    tileAId: TileId,
    tileBId: TileId,
    cb: BoardAnimationCallbacks,
    token: AbortToken
  ): Promise<void> {
    const entryA = cb.activeTiles.get(tileAId);
    const entryB = cb.activeTiles.get(tileBId);
    if (!entryA || !entryB) {
      return;
    }

    const posA = cb.mapper.gridToLocal(a.col, a.row);
    const posB = cb.mapper.gridToLocal(b.col, b.row);
    cb.vfx.playTeleportHalo(posA, posB, token);

    entryA.view.setTeleportSelected(false);
    entryB.view.setTeleportSelected(false);
    entryA.view.node.zIndex = 600;
    entryB.view.node.zIndex = 500;

    const midX = (posA.x + posB.x) / 2;
    const midY = (posA.y + posB.y) / 2;
    const dx = posB.x - posA.x;
    const dy = posB.y - posA.y;
    const dist = Math.max(1, Math.sqrt(dx * dx + dy * dy));
    const perpX = (-dy / dist) * 42;
    const perpY = (dx / dist) * 42;

    await Promise.all([
      runTween(
        entryA.view.node,
        (t) =>
          t
            .to(0.13, { x: midX + perpX, y: midY + perpY, scale: 1.16 }, { easing: 'sineOut' })
            .to(0.13, { x: posB.x, y: posB.y, scale: 1.0 }, { easing: 'sineIn' }),
        token
      ),
      runTween(
        entryB.view.node,
        (t) =>
          t
            .to(0.13, { x: midX - perpX, y: midY - perpY, scale: 0.92 }, { easing: 'sineOut' })
            .to(0.13, { x: posA.x, y: posA.y, scale: 1.0 }, { easing: 'sineIn' }),
        token
      ),
    ]);

    if (!token.isAborted) {
      entryA.coord = b;
      entryB.coord = a;
      entryA.view.node.zIndex = cb.mapper.getZIndex(b.row);
      entryB.view.node.zIndex = cb.mapper.getZIndex(a.row);
    }
  }

  private async playGravity(
    moves: readonly TileFallMove[],
    cb: BoardAnimationCallbacks,
    token: AbortToken
  ): Promise<void> {
    const tasks: Array<Promise<void>> = [];

    for (const move of moves) {
      const entry = cb.activeTiles.get(move.tileId);
      if (!entry) {
        continue;
      }

      const targetPos = cb.mapper.gridToLocal(move.to.col, move.to.row);
      const deltaRows = Math.max(1, move.from.row - move.to.row);
      const duration = (ANIM.dropBaseMs + ANIM.dropSqrtFactorMs * Math.sqrt(deltaRows)) / 1000;
      const stagger = move.to.col * ANIM.columnDropStaggerSec;

      entry.coord = move.to;
      entry.view.node.zIndex = cb.mapper.getZIndex(move.to.row);

      tasks.push(this.animateTileDrop(entry.view.node, targetPos, duration, stagger, token));
    }

    await Promise.all(tasks);
  }

  private async playRefill(
    spawns: readonly TileSpawnInfo[],
    cb: BoardAnimationCallbacks,
    token: AbortToken
  ): Promise<void> {
    const tasks = spawns.map((info) => {
      const entry = cb.spawnTileView(info.tile, info.to);
      const startRow = cb.mapper.rows + info.spawnOrderInColumn + 0.35;
      const startPos = cb.mapper.gridToLocal(info.to.col, startRow);
      const targetPos = cb.mapper.gridToLocal(info.to.col, info.to.row);

      entry.view.node.setPosition(startPos.x, startPos.y);
      entry.view.node.zIndex = cb.mapper.getZIndex(info.to.row);

      const deltaRows = Math.max(1, startRow - info.to.row);
      const duration =
        (ANIM.refillBaseMs + ANIM.dropSqrtFactorMs * Math.sqrt(deltaRows)) / 1000;
      const stagger =
        info.to.col * ANIM.columnDropStaggerSec +
        info.spawnOrderInColumn * ANIM.spawnRowStaggerSec;

      return this.animateTileDrop(entry.view.node, targetPos, duration, stagger, token);
    });

    await Promise.all(tasks);
  }

  private animateTileDrop(
    node: cc.Node,
    targetPos: { x: number; y: number },
    duration: number,
    stagger: number,
    token: AbortToken
  ): Promise<void> {
    return runTween(
      node,
      (t) =>
        t
          .delay(stagger)
          .to(duration, { x: targetPos.x, y: targetPos.y }, { easing: 'quadIn' })
          .to(0.04, { scaleX: 1.08, scaleY: 0.9 }, { easing: 'sineOut' })
          .to(0.055, { scaleX: 1.0, scaleY: 1.0 }, { easing: 'sineOut' }),
      token
    );
  }

  private async playBoardShuffle(
    shuffleNumber: number,
    maxShuffles: number,
    moves: readonly TileFallMove[],
    cb: BoardAnimationCallbacks,
    token: AbortToken
  ): Promise<void> {
    cb.onShuffleBanner(shuffleNumber, maxShuffles);
    await delaySeconds(ANIM.shuffleIntroDelaySec, token);
    if (token.isAborted) {
      return;
    }

    for (const move of moves) {
      const entry = cb.activeTiles.get(move.tileId);
      if (entry) {
        entry.coord = move.to;
      }
    }

    const allEntries = Array.from(cb.activeTiles.values());
    await Promise.all(
      allEntries.map((entry) =>
        runTween(
          entry.view.node,
          (t) => t.to(0.18, { x: 0, y: 0, scale: 0.82 }, { easing: 'cubicIn' }),
          token
        )
      )
    );

    if (token.isAborted) {
      return;
    }

    await Promise.all(
      allEntries.map((entry) => {
        const dest = cb.mapper.gridToLocal(entry.coord.col, entry.coord.row);
        entry.view.node.zIndex = cb.mapper.getZIndex(entry.coord.row);
        return runTween(
          entry.view.node,
          (t) => t.to(0.28, { x: dest.x, y: dest.y, scale: 1.0 }, { easing: 'backOut' }),
          token
        );
      })
    );
  }

  private playBoardShake(
    target: cc.Node,
    restPos: { readonly x: number; readonly y: number },
    amplitude: number,
    duration: number,
    token: AbortToken
  ): void {
    if (!cc.isValid(target, true) || token.isAborted) {
      return;
    }
    stopTweensOnTarget(target);
    target.setPosition(restPos.x, restPos.y);
    const step = duration / 4;
    runTween(
      target,
      (t) =>
        t
          .to(step, { x: restPos.x + amplitude, y: restPos.y - amplitude * 0.5 })
          .to(step, { x: restPos.x - amplitude, y: restPos.y + amplitude * 0.5 })
          .to(step, {
            x: restPos.x + amplitude * 0.5,
            y: restPos.y + amplitude * 0.3,
          })
          .to(step, { x: restPos.x, y: restPos.y }),
      token
    );
  }
}
