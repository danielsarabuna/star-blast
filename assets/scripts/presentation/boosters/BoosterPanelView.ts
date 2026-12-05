import { IBoosterActionHandler } from '../../application/ports/IGameSessionPorts';
import { AppEventMap } from '../../common/events/AppEventMap';
import { IEventSubscriber } from '../../common/events/IEventBus';
import { CompositeDisposable } from '../../common/lifecycle/CompositeDisposable';
import { BoosterSnapshot, BoosterType } from '../../common/types/BoosterTypes';
import { GameFlowState } from '../../common/types/GameStateTypes';
import { BoosterButtonView } from './BoosterButtonView';

const { ccclass, property } = cc._decorator;

@ccclass
export class BoosterPanelView extends cc.Component {
  @property(BoosterButtonView)
  public teleportButton: BoosterButtonView | null = null;

  @property(BoosterButtonView)
  public bombButton: BoosterButtonView | null = null;

  private disposables = new CompositeDisposable();
  private actions: IBoosterActionHandler | null = null;

  public bind(
    events: IEventSubscriber<AppEventMap>,
    actions: IBoosterActionHandler
  ): void {
    this.disposables.dispose();
    this.disposables = new CompositeDisposable();
    this.actions = actions;

    const handleClick = (type: BoosterType): void => {
      if (this.actions) {
        this.actions.activateBooster(type);
      }
    };

    if (this.teleportButton) {
      this.teleportButton.configure(BoosterType.Teleport, handleClick);
    }
    if (this.bombButton) {
      this.bombButton.configure(BoosterType.Bomb, handleClick);
    }

    this.disposables.add(
      events.subscribe('LevelStarted', (ev) => {
        this.updateCounts(ev.progress.boosters);
        this.updateActiveBooster(null);
        this.setLocked(false);
      })
    );

    this.disposables.add(
      events.subscribe('BoosterModeChanged', (ev) => {
        this.updateActiveBooster(ev.activeBooster);
      })
    );

    this.disposables.add(
      events.subscribe('FlowStateChanged', (ev) => {
        const locked =
          ev.current === GameFlowState.Resolving ||
          ev.current === GameFlowState.Won ||
          ev.current === GameFlowState.Lost;
        this.setLocked(locked);
      })
    );
  }

  public updateCounts(boosters: BoosterSnapshot): void {
    if (this.teleportButton) {
      this.teleportButton.setCount(boosters[BoosterType.Teleport]);
    }
    if (this.bombButton) {
      this.bombButton.setCount(boosters[BoosterType.Bomb]);
    }
  }

  protected onDestroy(): void {
    this.disposables.dispose();
  }

  private updateActiveBooster(activeBooster: BoosterType | null): void {
    if (this.teleportButton) {
      this.teleportButton.setActiveMode(activeBooster === BoosterType.Teleport);
    }
    if (this.bombButton) {
      this.bombButton.setActiveMode(activeBooster === BoosterType.Bomb);
    }
  }

  private setLocked(locked: boolean): void {
    if (this.teleportButton) {
      this.teleportButton.setLocked(locked);
    }
    if (this.bombButton) {
      this.bombButton.setLocked(locked);
    }
  }
}
