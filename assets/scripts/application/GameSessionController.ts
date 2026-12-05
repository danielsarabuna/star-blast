import { AppEventMap } from '../common/events/AppEventMap';
import { IEventPublisher } from '../common/events/IEventBus';
import { ResolutionStep, TurnResult } from '../common/events/ResolutionStep';
import { IDisposable } from '../common/lifecycle/IDisposable';
import { BoosterType } from '../common/types/BoosterTypes';
import {
  BoardSnapshot,
  GameFlowState,
  GameOutcome,
  MatchProgress,
} from '../common/types/GameStateTypes';
import { coordsEqual, GridCoord } from '../common/types/GridCoord';
import { LevelConfig } from '../common/types/LevelConfig';
import { TileKind } from '../common/types/TileTypes';
import { BoosterInventory } from '../domain/boosters/BoosterInventory';
import { BoardGrid } from '../domain/model/BoardGrid';
import { IBoardInitializer } from '../domain/services/BoardInitializer';
import { IGameSession } from './ports/IGameSessionPorts';
import { TurnResolver } from './TurnResolver';

export class GameSessionController implements IGameSession, IDisposable {
  private readonly grid: BoardGrid;
  private boosters: BoosterInventory;
  private flowState: GameFlowState = GameFlowState.Idle;
  private activeBooster: BoosterType | null = null;
  private selectedBoosterCoord: GridCoord | null = null;
  private score = 0;
  private movesLeft: number;
  private shufflesUsed = 0;
  private pendingOutcome: GameOutcome = { status: 'ongoing' };
  private disposed = false;

  constructor(
    private readonly config: LevelConfig,
    private readonly boardInitializer: IBoardInitializer,
    private readonly turnResolver: TurnResolver,
    private readonly eventPublisher: IEventPublisher<AppEventMap>
  ) {
    this.grid = new BoardGrid(config.cols, config.rows);
    this.boosters = new BoosterInventory(config.initialBoosters);
    this.movesLeft = config.maxMoves;
  }

  public getFlowState(): GameFlowState {
    return this.flowState;
  }

  public getActiveBooster(): BoosterType | null {
    return this.activeBooster;
  }

  public getBoardSnapshot(): BoardSnapshot {
    return this.grid.toSnapshot();
  }

  public getProgress(): MatchProgress {
    return {
      score: this.score,
      targetScore: this.config.targetScore,
      movesLeft: this.movesLeft,
      shufflesUsed: this.shufflesUsed,
      maxShuffles: this.config.maxShuffles,
      boosters: this.boosters.toSnapshot(),
    };
  }

  public startLevel(): void {
    if (this.disposed) {
      return;
    }

    this.boardInitializer.initialize(this.grid, this.config);

    this.score = 0;
    this.movesLeft = this.config.maxMoves;
    this.shufflesUsed = 0;
    this.boosters = new BoosterInventory(this.config.initialBoosters);
    this.activeBooster = null;
    this.selectedBoosterCoord = null;
    this.pendingOutcome = { status: 'ongoing' };
    this.transitionTo(GameFlowState.Idle);

    this.eventPublisher.publish('LevelStarted', {
      snapshot: this.grid.toSnapshot(),
      progress: this.getProgress(),
    });
  }

  public activateBooster(type: BoosterType): boolean {
    if (this.disposed || !this.isInteractiveState()) {
      return false;
    }

    if (this.activeBooster === type) {
      this.cancelBooster();
      return false;
    }

    if (!this.boosters.has(type)) {
      return false;
    }

    this.activeBooster = type;
    this.selectedBoosterCoord = null;
    this.transitionTo(GameFlowState.BoosterTargeting);
    this.publishBoosterMode();
    return true;
  }

  public cancelBooster(): void {
    if (this.disposed || !this.isBoosterSelectionState()) {
      return;
    }

    this.activeBooster = null;
    this.selectedBoosterCoord = null;
    this.transitionTo(GameFlowState.Idle);
    this.publishBoosterMode();
  }

  public handleTileClick(coord: GridCoord): TurnResult | null {
    if (this.disposed || !this.grid.isInside(coord) || !this.isInteractiveState()) {
      return null;
    }

    if (this.isBoosterSelectionState()) {
      return this.handleBoosterTargetClick(coord);
    }

    const tile = this.grid.get(coord);
    if (tile === null) {
      return null;
    }

    const resolution =
      tile.kind === TileKind.Super
        ? this.turnResolver.resolveSuperTileClick(this.grid, coord, this.config)
        : this.turnResolver.resolveNormalClick(this.grid, coord, this.config);

    if (!resolution.applied) {
      if (resolution.invalidNormalClick) {
        this.eventPublisher.publish('InvalidTileClicked', { coord });
      }
      return null;
    }

    this.movesLeft = Math.max(0, this.movesLeft - 1);
    this.score += resolution.scoreDelta;
    return this.commitTurn(resolution.steps, resolution.needsGravity, false);
  }

  public completePresentation(): void {
    if (this.disposed || this.flowState !== GameFlowState.Resolving) {
      return;
    }

    if (this.pendingOutcome.status === 'won') {
      this.transitionTo(GameFlowState.Won);
    } else if (this.pendingOutcome.status === 'lost') {
      this.transitionTo(GameFlowState.Lost);
    } else {
      this.transitionTo(GameFlowState.Idle);
    }
  }

  public dispose(): void {
    this.disposed = true;
  }

  private isInteractiveState(): boolean {
    return this.flowState === GameFlowState.Idle || this.isBoosterSelectionState();
  }

  private isBoosterSelectionState(): boolean {
    return (
      this.flowState === GameFlowState.BoosterTargeting ||
      this.flowState === GameFlowState.TeleportFirstSelected
    );
  }

  private handleBoosterTargetClick(coord: GridCoord): TurnResult | null {
    if (this.activeBooster === null) {
      return null;
    }

    const requiredTargets = this.turnResolver.getRequiredBoosterTargets(
      this.activeBooster
    );

    if (requiredTargets === 2) {
      if (this.selectedBoosterCoord === null) {
        if (this.grid.get(coord) === null) {
          return null;
        }
        this.selectedBoosterCoord = coord;
        this.transitionTo(GameFlowState.TeleportFirstSelected);
        this.publishBoosterMode();
        return null;
      }

      if (coordsEqual(this.selectedBoosterCoord, coord)) {
        this.selectedBoosterCoord = null;
        this.transitionTo(GameFlowState.BoosterTargeting);
        this.publishBoosterMode();
        return null;
      }

      return this.executeBooster(this.activeBooster, [
        this.selectedBoosterCoord,
        coord,
      ]);
    }

    return this.executeBooster(this.activeBooster, [coord]);
  }

  private executeBooster(
    boosterType: BoosterType,
    targets: readonly GridCoord[]
  ): TurnResult | null {
    if (!this.boosters.has(boosterType)) {
      this.cancelBooster();
      return null;
    }

    const resolution = this.turnResolver.resolveBooster(
      this.grid,
      boosterType,
      targets,
      this.config
    );
    if (!resolution.applied) {
      return null;
    }

    this.boosters.consume(boosterType);
    this.activeBooster = null;
    this.selectedBoosterCoord = null;
    this.score += resolution.scoreDelta;

    return this.commitTurn(resolution.steps, resolution.needsGravity, true);
  }

  private commitTurn(
    initialSteps: ResolutionStep[],
    needsGravity: boolean,
    boosterModeCleared: boolean
  ): TurnResult {
    const postMove = this.turnResolver.resolvePostMove(
      this.grid,
      this.config,
      needsGravity,
      this.score,
      this.movesLeft,
      this.shufflesUsed
    );

    this.shufflesUsed += postMove.shufflesIncrement;

    const steps: ResolutionStep[] = initialSteps.concat(postMove.steps);
    steps.push({
      type: 'progress_updated',
      score: this.score,
      targetScore: this.config.targetScore,
      movesLeft: this.movesLeft,
      boosters: this.boosters.toSnapshot(),
    });

    if (postMove.shuffleStep !== null) {
      steps.push(postMove.shuffleStep);
    }

    if (postMove.outcome.status !== 'ongoing') {
      steps.push({ type: 'game_finished', outcome: postMove.outcome });
    }

    this.pendingOutcome = postMove.outcome;
    this.transitionTo(GameFlowState.Resolving);

    if (boosterModeCleared) {
      this.publishBoosterMode();
    }

    const result: TurnResult = {
      steps,
      finalProgress: this.getProgress(),
      outcome: postMove.outcome,
    };

    this.eventPublisher.publish('TurnResolved', { result });
    return result;
  }

  private publishBoosterMode(): void {
    this.eventPublisher.publish('BoosterModeChanged', {
      activeBooster: this.activeBooster,
      selectedCoord: this.selectedBoosterCoord,
    });
  }

  private transitionTo(next: GameFlowState): void {
    if (this.flowState === next) {
      return;
    }
    this.flowState = next;
    this.eventPublisher.publish('FlowStateChanged', { current: next });
  }
}
