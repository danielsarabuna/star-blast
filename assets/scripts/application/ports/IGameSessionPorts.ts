import { TurnResult } from '../../common/events/ResolutionStep';
import { BoosterType } from '../../common/types/BoosterTypes';
import { GridCoord } from '../../common/types/GridCoord';

export interface IBoardActionHandler {
  handleTileClick(coord: GridCoord): TurnResult | null;
  completePresentation(): void;
}

export interface IBoosterActionHandler {
  activateBooster(type: BoosterType): boolean;
  cancelBooster(): void;
}

export interface IGameSession extends IBoardActionHandler, IBoosterActionHandler {
  startLevel(): void;
}
