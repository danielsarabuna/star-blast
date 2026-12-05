import { BoosterType } from '../types/BoosterTypes';
import { BoardSnapshot, GameFlowState, MatchProgress } from '../types/GameStateTypes';
import { GridCoord } from '../types/GridCoord';
import { TurnResult } from './ResolutionStep';

export interface LevelStartedEvent {
  readonly snapshot: BoardSnapshot;
  readonly progress: MatchProgress;
}

export interface TurnResolvedEvent {
  readonly result: TurnResult;
}

export interface InvalidTileClickedEvent {
  readonly coord: GridCoord;
}

export interface BoosterModeChangedEvent {
  readonly activeBooster: BoosterType | null;
  readonly selectedCoord: GridCoord | null;
}

export interface FlowStateChangedEvent {
  readonly current: GameFlowState;
}

export interface AppEventMap {
  LevelStarted: LevelStartedEvent;
  TurnResolved: TurnResolvedEvent;
  InvalidTileClicked: InvalidTileClickedEvent;
  BoosterModeChanged: BoosterModeChangedEvent;
  FlowStateChanged: FlowStateChangedEvent;
}
