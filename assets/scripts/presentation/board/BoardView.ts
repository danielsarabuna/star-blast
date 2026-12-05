import { IBoardActionHandler } from '../../application/ports/IGameSessionPorts';
import { AppEventMap } from '../../common/events/AppEventMap';
import { IEventSubscriber } from '../../common/events/IEventBus';
import { CompositeDisposable } from '../../common/lifecycle/CompositeDisposable';
import { assertNever } from '../../common/types/AssertNever';
import { BoosterSnapshot, BoosterType } from '../../common/types/BoosterTypes';
import {
  BoardSnapshot,
  GameOutcome,
  MatchProgress,
} from '../../common/types/GameStateTypes';
import { coordsEqual, GridCoord } from '../../common/types/GridCoord';
import { TileId, TileModel } from '../../common/types/TileTypes';
import { AbortToken, runTween, stopTweensOnTarget } from '../common/AbortToken';
import { CocosNodePool } from '../common/CocosNodePool';
import { SpriteCatalog } from '../common/SpriteCatalog';
import { UI_TEXT } from '../common/UiText';
import { VfxController } from '../vfx/VfxController';
import {
  ActiveTileEntry,
  BoardAnimationSequencer,
} from './BoardAnimationSequencer';
import { BoardCoordinateMapper } from './BoardCoordinateMapper';
import { TileView } from './TileView';

const { ccclass, property } = cc._decorator;

const BOOSTER_HIGHLIGHT_RGB: Record<BoosterType, readonly [number, number, number]> = {
  [BoosterType.Bomb]: [255, 110, 80],
  [BoosterType.Teleport]: [210, 100, 255],
};

export interface BoardPresentationHooks {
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

@ccclass
export class BoardView extends cc.Component {
  @property(cc.Node)
  public tilesLayer: cc.Node | null = null;

  @property(cc.Node)
  public selectionHighlight: cc.Node | null = null;

  @property(cc.Node)
  public boosterHintNode: cc.Node | null = null;

  @property(cc.Label)
  public boosterHintLabel: cc.Label | null = null;

  @property(VfxController)
  public vfxController: VfxController | null = null;

  @property(cc.Prefab)
  public tilePrefab: cc.Prefab | null = null;

  @property(cc.Float)
  public tileWidth = 100;

  @property(cc.Float)
  public tileHeight = 112;

  @property(cc.Float)
  public pitchX = 99.6;

  @property(cc.Float)
  public pitchY = 101;

  private tilePool: CocosNodePool<TileView> | null = null;
  private preallocatedPoolSize = 0;
  private readonly activeTiles = new Map<TileId, ActiveTileEntry>();
  private readonly sequencer = new BoardAnimationSequencer();
  private mapper: BoardCoordinateMapper | null = null;
  private catalog: SpriteCatalog | null = null;
  private actions: IBoardActionHandler | null = null;
  private hooks: BoardPresentationHooks | null = null;
  private abortToken: AbortToken = new AbortToken();
  private disposables = new CompositeDisposable();
  private highlightedTileId: TileId | null = null;
  private introPending = false;
  private boardRestPos: { x: number; y: number } = { x: 0, y: 0 };

  public initialize(catalog: SpriteCatalog): void {
    this.catalog = catalog;
    this.boardRestPos = { x: this.node.x, y: this.node.y };
    if (this.vfxController) {
      this.vfxController.bind(catalog);
    }
    if (this.tilePrefab && !this.tilePool) {
      this.tilePool = new CocosNodePool<TileView>(this.tilePrefab, TileView);
      this.preallocatedPoolSize = 0;
    }
    if (this.tilesLayer) {
      this.tilesLayer.off(cc.Node.EventType.TOUCH_END, this.onBoardTouchEnd, this);
      this.tilesLayer.on(cc.Node.EventType.TOUCH_END, this.onBoardTouchEnd, this);
    }
    if (this.selectionHighlight) {
      this.selectionHighlight.active = false;
    }
    if (this.boosterHintNode) {
      this.boosterHintNode.active = false;
    }
  }

  public bind(
    events: IEventSubscriber<AppEventMap>,
    actions: IBoardActionHandler,
    hooks: BoardPresentationHooks,
    abortToken: AbortToken
  ): void {
    this.disposables.dispose();
    this.disposables = new CompositeDisposable();

    this.actions = actions;
    this.hooks = hooks;
    this.abortToken = abortToken;

    this.clearBoardVisuals();

    this.disposables.add(
      events.subscribe('LevelStarted', (ev) => {
        this.renderInitialSnapshot(ev.snapshot);
      })
    );

    this.disposables.add(
      events.subscribe('TurnResolved', (ev) => {
        this.playTurnResult(ev.result);
      })
    );

    this.disposables.add(
      events.subscribe('InvalidTileClicked', (ev) => {
        this.playInvalidShake(ev.coord);
      })
    );

    this.disposables.add(
      events.subscribe('BoosterModeChanged', (ev) => {
        this.updateBoosterVisuals(ev.activeBooster, ev.selectedCoord);
      })
    );
  }

  public clearBoardVisuals(): void {
    this.highlightedTileId = null;
    this.introPending = false;
    stopTweensOnTarget(this.node);
    this.node.setPosition(this.boardRestPos.x, this.boardRestPos.y);
    if (this.selectionHighlight) {
      cc.Tween.stopAllByTarget(this.selectionHighlight);
      this.selectionHighlight.active = false;
    }
    if (this.boosterHintNode) {
      this.boosterHintNode.active = false;
    }
    if (this.vfxController) {
      this.vfxController.clearAll();
    }
    for (const id of Array.from(this.activeTiles.keys())) {
      this.releaseTileView(id);
    }
    this.activeTiles.clear();
  }

  protected onDestroy(): void {
    this.disposables.dispose();
    if (this.tilesLayer && cc.isValid(this.tilesLayer)) {
      this.tilesLayer.off(cc.Node.EventType.TOUCH_END, this.onBoardTouchEnd, this);
    }
    this.clearBoardVisuals();
    if (this.tilePool) {
      this.tilePool.clear();
      this.tilePool = null;
    }
  }

  private onBoardTouchEnd(event: cc.Event.EventTouch): void {
    if (!this.tilesLayer || !this.actions || !this.mapper) {
      return;
    }
    const localPos = this.tilesLayer.convertToNodeSpaceAR(event.getLocation());
    const coord = this.mapper.localToGrid(localPos.x, localPos.y);
    if (coord !== null) {
      event.stopPropagation();
      this.actions.handleTileClick(coord);
    }
  }

  private renderInitialSnapshot(snapshot: BoardSnapshot): void {
    this.clearBoardVisuals();
    const mapper = new BoardCoordinateMapper(snapshot.cols, snapshot.rows, {
      tileWidth: this.tileWidth,
      tileHeight: this.tileHeight,
      pitchX: this.pitchX,
      pitchY: this.pitchY,
    });
    this.mapper = mapper;

    if (this.tilePool) {
      const requiredCapacity = snapshot.cols * snapshot.rows + snapshot.cols;
      if (requiredCapacity > this.preallocatedPoolSize) {
        this.tilePool.preallocate(requiredCapacity - this.preallocatedPoolSize);
        this.preallocatedPoolSize = requiredCapacity;
      }
    }

    if (this.tilesLayer && this.tilesLayer.width > 0 && this.tilesLayer.height > 0) {
      const fitScale = Math.min(
        1,
        this.tilesLayer.width / mapper.getBoardPixelWidth(),
        this.tilesLayer.height / mapper.getBoardPixelHeight()
      );
      this.tilesLayer.setScale(fitScale);
      if (this.vfxController) {
        this.vfxController.node.setScale(fitScale);
      }
    }

    this.introPending = true;

    const token = this.abortToken;
    const introTasks: Array<Promise<void>> = [];

    for (let col = 0; col < snapshot.cols; col++) {
      for (let row = 0; row < snapshot.rows; row++) {
        const tile = snapshot.cells[col][row];
        if (!tile) {
          continue;
        }
        const entry = this.spawnTileView(tile, { col, row });
        const targetPos = mapper.gridToLocal(col, row);
        entry.view.node.setPosition(targetPos.x, targetPos.y + 42);
        entry.view.node.opacity = 0;
        entry.view.node.zIndex = mapper.getZIndex(row);

        const delay = col * 0.016 + row * 0.012;
        introTasks.push(
          runTween(
            entry.view.node,
            (t) =>
              t
                .delay(delay)
                .to(
                  0.22,
                  { y: targetPos.y, opacity: 255 },
                  { easing: 'cubicOut' }
                ),
            token
          )
        );
      }
    }

    Promise.all(introTasks).then(() => {
      if (token === this.abortToken) {
        this.introPending = false;
      }
    });
  }

  private snapIntroToRest(): void {
    if (!this.introPending || !this.mapper) {
      return;
    }
    const mapper = this.mapper;
    this.introPending = false;
    this.activeTiles.forEach((entry) => {
      stopTweensOnTarget(entry.view.node);
      const pos = mapper.gridToLocal(entry.coord.col, entry.coord.row);
      entry.view.node.setPosition(pos.x, pos.y);
      entry.view.node.setScale(1);
      entry.view.node.opacity = 255;
    });
  }

  private playTurnResult(result: AppEventMap['TurnResolved']['result']): void {
    this.snapIntroToRest();

    if (
      !this.tilesLayer ||
      !this.catalog ||
      !this.vfxController ||
      !this.hooks ||
      !this.mapper
    ) {
      if (this.actions) {
        this.actions.completePresentation();
      }
      return;
    }

    const token = this.abortToken;
    const hooks = this.hooks;
    const actions = this.actions;
    const mapper = this.mapper;

    const complete = (): void => {
      if (!token.isAborted && actions) {
        actions.completePresentation();
      }
    };

    this.sequencer
      .playTurn(
        result,
        {
          boardShakeTarget: this.node,
          boardRestPos: this.boardRestPos,
          mapper,
          catalog: this.catalog,
          vfx: this.vfxController,
          activeTiles: this.activeTiles,
          spawnTileView: (tile, coord) => this.spawnTileView(tile, coord),
          releaseTileView: (tileId) => this.releaseTileView(tileId),
          onProgressStep: (score, targetScore, movesLeft, boosters) =>
            hooks.onProgressStep(score, targetScore, movesLeft, boosters),
          onShuffleBanner: (shuffleNumber, maxShuffles) =>
            hooks.onShuffleBanner(shuffleNumber, maxShuffles),
          onGameFinished: (outcome, finalProgress) =>
            hooks.onGameFinished(outcome, finalProgress),
        },
        token
      )
      .then(complete, (err: unknown) => {
        cc.error('BoardView.playTurnResult failed:', err);
        complete();
      });
  }

  private playInvalidShake(coord: GridCoord): void {
    this.snapIntroToRest();

    if (!this.mapper) {
      return;
    }
    const entry = this.findEntryAtCoord(coord);
    if (!entry) {
      return;
    }
    const basePos = this.mapper.gridToLocal(coord.col, coord.row);
    stopTweensOnTarget(entry.view.node);
    entry.view.node.setPosition(basePos.x, basePos.y);
    entry.view.node.setScale(1);
    entry.view.node.opacity = 255;

    runTween(
      entry.view.node,
      (t) =>
        t
          .to(0.045, { x: basePos.x - 8, scale: 0.94 }, { easing: 'sineInOut' })
          .to(0.045, { x: basePos.x + 8, scale: 0.94 }, { easing: 'sineInOut' })
          .to(0.045, { x: basePos.x - 5, scale: 0.97 }, { easing: 'sineInOut' })
          .to(0.045, { x: basePos.x, scale: 1.0 }, { easing: 'sineOut' }),
      this.abortToken
    );
  }

  private updateBoosterVisuals(
    activeBooster: BoosterType | null,
    selectedCoord: GridCoord | null
  ): void {
    if (this.highlightedTileId !== null) {
      const prev = this.activeTiles.get(this.highlightedTileId);
      if (prev) {
        prev.view.setTeleportSelected(false);
        if (this.mapper) {
          prev.view.node.zIndex = this.mapper.getZIndex(prev.coord.row);
        }
      }
      this.highlightedTileId = null;
    }

    if (this.selectionHighlight) {
      cc.Tween.stopAllByTarget(this.selectionHighlight);
      if (activeBooster !== null) {
        const [r, g, b] = BOOSTER_HIGHLIGHT_RGB[activeBooster];
        this.selectionHighlight.active = true;
        this.selectionHighlight.color = new cc.Color(r, g, b, 255);
        this.selectionHighlight.opacity = 150;
        cc.tween(this.selectionHighlight)
          .repeatForever(
            cc
              .tween()
              .to(0.45, { opacity: 245 }, { easing: 'sineInOut' })
              .to(0.45, { opacity: 115 }, { easing: 'sineInOut' })
          )
          .start();
      } else {
        this.selectionHighlight.active = false;
      }
    }

    if (this.boosterHintNode && this.boosterHintLabel) {
      if (activeBooster === null) {
        this.boosterHintNode.active = false;
      } else {
        this.boosterHintNode.active = true;
        this.boosterHintLabel.string = this.getBoosterHintText(
          activeBooster,
          selectedCoord
        );
      }
    }

    if (selectedCoord !== null) {
      const entry = this.findEntryAtCoord(selectedCoord);
      if (entry) {
        this.highlightedTileId = entry.model.id;
        entry.view.setTeleportSelected(true);
        entry.view.node.zIndex = 500;
      }
    }
  }

  private getBoosterHintText(
    booster: BoosterType,
    selectedCoord: GridCoord | null
  ): string {
    switch (booster) {
      case BoosterType.Bomb:
        return UI_TEXT.boosterBombHint;
      case BoosterType.Teleport:
        return selectedCoord === null
          ? UI_TEXT.boosterTeleportFirstHint
          : UI_TEXT.boosterTeleportSecondHint;
      default:
        return assertNever(booster);
    }
  }

  private findEntryAtCoord(coord: GridCoord): ActiveTileEntry | null {
    let found: ActiveTileEntry | null = null;
    this.activeTiles.forEach((entry) => {
      if (found === null && coordsEqual(entry.coord, coord)) {
        found = entry;
      }
    });
    return found;
  }

  private spawnTileView(tile: TileModel, coord: GridCoord): ActiveTileEntry {
    if (!this.tilePool || !this.tilesLayer || !this.catalog || !this.mapper) {
      throw new Error('BoardView is not initialized before spawning tiles');
    }

    const view = this.tilePool.acquire();
    view.configure(
      tile,
      this.catalog.getTileSprite(tile),
      this.tileWidth,
      this.tileHeight
    );
    view.node.parent = this.tilesLayer;
    view.node.zIndex = this.mapper.getZIndex(coord.row);

    const entry: ActiveTileEntry = { view, coord, model: tile };
    this.activeTiles.set(tile.id, entry);
    return entry;
  }

  private releaseTileView(tileId: TileId): void {
    const entry = this.activeTiles.get(tileId);
    if (!entry) {
      return;
    }
    this.activeTiles.delete(tileId);
    if (this.tilePool) {
      this.tilePool.release(entry.view);
    } else if (cc.isValid(entry.view.node)) {
      entry.view.node.destroy();
    }
  }
}
