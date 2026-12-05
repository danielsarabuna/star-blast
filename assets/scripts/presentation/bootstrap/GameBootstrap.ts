import { IBoosterActionHandler } from '../../application/ports/IGameSessionPorts';
import { parseLevelConfig } from '../../infrastructure/config/LevelConfigParser';
import { IServiceScope } from '../../infrastructure/di/IContainer';
import { TOKENS } from '../../infrastructure/di/Tokens';
import { BoardView } from '../board/BoardView';
import { BoosterPanelView } from '../boosters/BoosterPanelView';
import { AbortToken } from '../common/AbortToken';
import { SpriteCatalog } from '../common/SpriteCatalog';
import { HudView } from '../hud/HudView';
import { ShuffleToastView } from '../hud/ShuffleToastView';
import { ResultPopupView } from '../popups/ResultPopupView';
import { GameCompositionRoot } from './GameCompositionRoot';

const { ccclass, property } = cc._decorator;

@ccclass
export class GameBootstrap extends cc.Component {
  @property(cc.JsonAsset)
  public levelConfigAsset: cc.JsonAsset | null = null;

  @property(SpriteCatalog)
  public spriteCatalog: SpriteCatalog | null = null;

  @property(BoardView)
  public boardView: BoardView | null = null;

  @property(HudView)
  public hudView: HudView | null = null;

  @property(BoosterPanelView)
  public boosterPanelView: BoosterPanelView | null = null;

  @property(ShuffleToastView)
  public shuffleToastView: ShuffleToastView | null = null;

  @property(ResultPopupView)
  public resultPopupView: ResultPopupView | null = null;

  @property(cc.Node)
  public backdropCancelNode: cc.Node | null = null;

  private rootScope: IServiceScope | null = null;
  private levelScope: IServiceScope | null = null;
  private levelAbortToken: AbortToken = new AbortToken();
  private boosterActions: IBoosterActionHandler | null = null;

  protected onLoad(): void {
    this.rootScope = GameCompositionRoot.createRootScope();

    if (this.boardView && this.spriteCatalog) {
      this.boardView.initialize(this.spriteCatalog);
    }

    if (this.backdropCancelNode) {
      this.backdropCancelNode.on(
        cc.Node.EventType.TOUCH_END,
        this.onBackdropTouchEnd,
        this
      );
    }
  }

  protected start(): void {
    this.startNewLevel();
  }

  public startNewLevel(): void {
    if (!this.rootScope) {
      return;
    }

    this.levelAbortToken.abort();
    this.levelAbortToken = new AbortToken();

    if (this.levelScope) {
      this.levelScope.dispose();
      this.levelScope = null;
    }

    if (this.shuffleToastView) {
      this.shuffleToastView.hideImmediate();
    }
    if (this.resultPopupView) {
      this.resultPopupView.hideImmediate();
    }

    if (!this.levelConfigAsset) {
      throw new Error('GameBootstrap requires a levelConfigAsset reference');
    }

    this.levelScope = GameCompositionRoot.createLevelScope(
      this.rootScope,
      parseLevelConfig(this.levelConfigAsset.json)
    );

    const eventBus = this.levelScope.resolve(TOKENS.EventBus);
    const session = this.levelScope.resolve(TOKENS.GameSession);
    this.boosterActions = session;

    const token = this.levelAbortToken;

    if (this.hudView) {
      this.hudView.bind(eventBus, token);
    }

    if (this.boosterPanelView) {
      this.boosterPanelView.bind(eventBus, session);
    }

    if (this.resultPopupView) {
      this.resultPopupView.bind(() => {
        this.startNewLevel();
      });
    }

    if (this.boardView) {
      this.boardView.bind(
        eventBus,
        session,
        {
          onProgressStep: (score, targetScore, movesLeft, boosters) => {
            if (this.hudView) {
              this.hudView.updateProgress(score, targetScore, movesLeft);
            }
            if (this.boosterPanelView) {
              this.boosterPanelView.updateCounts(boosters);
            }
          },
          onShuffleBanner: (shuffleNumber, maxShuffles) => {
            if (this.shuffleToastView) {
              this.shuffleToastView.show(shuffleNumber, maxShuffles, token);
            }
          },
          onGameFinished: (outcome, finalProgress) => {
            if (this.resultPopupView) {
              this.resultPopupView.show(outcome, finalProgress, token);
            }
          },
        },
        token
      );
    }

    session.startLevel();
  }

  protected onDestroy(): void {
    this.levelAbortToken.abort();
    if (this.backdropCancelNode && cc.isValid(this.backdropCancelNode)) {
      this.backdropCancelNode.off(
        cc.Node.EventType.TOUCH_END,
        this.onBackdropTouchEnd,
        this
      );
    }
    if (this.levelScope) {
      this.levelScope.dispose();
      this.levelScope = null;
    }
    if (this.rootScope) {
      this.rootScope.dispose();
      this.rootScope = null;
    }
  }

  private onBackdropTouchEnd(): void {
    if (this.boosterActions) {
      this.boosterActions.cancelBooster();
    }
  }
}
