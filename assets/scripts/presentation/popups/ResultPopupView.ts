import { assertNever } from '../../common/types/AssertNever';
import { GameOutcome, MatchProgress } from '../../common/types/GameStateTypes';
import { AbortToken, runTween, stopTweensOnTarget } from '../common/AbortToken';
import { UI_TEXT } from '../common/UiText';

const { ccclass, property } = cc._decorator;

@ccclass
export class ResultPopupView extends cc.Component {
  @property(cc.Node)
  public dimmerNode: cc.Node | null = null;

  @property(cc.Node)
  public cardNode: cc.Node | null = null;

  @property(cc.Label)
  public titleLabel: cc.Label | null = null;

  @property(cc.Label)
  public subtitleLabel: cc.Label | null = null;

  @property(cc.Label)
  public scoreValueLabel: cc.Label | null = null;

  @property(cc.Label)
  public movesValueLabel: cc.Label | null = null;

  @property(cc.Node)
  public restartButtonNode: cc.Node | null = null;

  private onRestartCallback: (() => void) | null = null;
  private isRestarting = false;

  public bind(onRestart: () => void): void {
    this.onRestartCallback = onRestart;
    if (this.restartButtonNode) {
      this.restartButtonNode.off(
        cc.Node.EventType.TOUCH_END,
        this.onRestartClicked,
        this
      );
      this.restartButtonNode.on(
        cc.Node.EventType.TOUCH_END,
        this.onRestartClicked,
        this
      );
    }
  }

  public show(
    outcome: Exclude<GameOutcome, { status: 'ongoing' }>,
    progress: MatchProgress,
    token: AbortToken
  ): void {
    this.isRestarting = false;
    const isWin = outcome.status === 'won';

    if (this.titleLabel) {
      this.titleLabel.string = isWin ? UI_TEXT.winTitle : UI_TEXT.loseTitle;
      this.titleLabel.node.color = isWin
        ? new cc.Color(255, 228, 77, 255)
        : new cc.Color(255, 118, 148, 255);
    }

    if (this.subtitleLabel) {
      this.subtitleLabel.string = this.resolveSubtitle(outcome, progress.maxShuffles);
    }

    if (this.scoreValueLabel) {
      this.scoreValueLabel.string = `${progress.score}/${progress.targetScore}`;
    }

    if (this.movesValueLabel) {
      this.movesValueLabel.string = String(progress.movesLeft);
    }

    this.node.active = true;

    if (this.dimmerNode) {
      stopTweensOnTarget(this.dimmerNode);
      this.dimmerNode.opacity = 0;
      runTween(
        this.dimmerNode,
        (t) => t.to(0.2, { opacity: 192 }, { easing: 'quadOut' }),
        token
      );
    }

    if (this.cardNode) {
      stopTweensOnTarget(this.cardNode);
      this.cardNode.setScale(0.72);
      this.cardNode.opacity = 0;
      runTween(
        this.cardNode,
        (t) =>
          t
            .to(0.24, { scale: 1.04, opacity: 255 }, { easing: 'backOut' })
            .to(0.08, { scale: 1.0 }, { easing: 'sineOut' }),
        token
      );
    }
  }

  public hideImmediate(): void {
    this.isRestarting = false;
    if (this.dimmerNode && cc.isValid(this.dimmerNode)) {
      stopTweensOnTarget(this.dimmerNode);
    }
    if (this.cardNode && cc.isValid(this.cardNode)) {
      stopTweensOnTarget(this.cardNode);
    }
    if (this.restartButtonNode && cc.isValid(this.restartButtonNode)) {
      cc.Tween.stopAllByTarget(this.restartButtonNode);
      this.restartButtonNode.setScale(1);
    }
    this.node.active = false;
  }

  protected onDestroy(): void {
    if (this.dimmerNode && cc.isValid(this.dimmerNode)) {
      stopTweensOnTarget(this.dimmerNode);
    }
    if (this.cardNode && cc.isValid(this.cardNode)) {
      stopTweensOnTarget(this.cardNode);
    }
    if (this.restartButtonNode && cc.isValid(this.restartButtonNode)) {
      cc.Tween.stopAllByTarget(this.restartButtonNode);
      this.restartButtonNode.off(
        cc.Node.EventType.TOUCH_END,
        this.onRestartClicked,
        this
      );
    }
  }

  private resolveSubtitle(
    outcome: Exclude<GameOutcome, { status: 'ongoing' }>,
    maxShuffles: number
  ): string {
    if (outcome.status === 'won') {
      return UI_TEXT.winSubtitle;
    }
    switch (outcome.reason) {
      case 'out_of_moves':
        return UI_TEXT.outOfMovesSubtitle;
      case 'deadlock_after_max_shuffles':
        return UI_TEXT.deadlockSubtitle(maxShuffles);
      default:
        return assertNever(outcome.reason);
    }
  }

  private onRestartClicked(event: cc.Event.EventTouch): void {
    event.stopPropagation();
    if (this.isRestarting) {
      return;
    }
    this.isRestarting = true;

    if (this.restartButtonNode && cc.isValid(this.restartButtonNode)) {
      cc.Tween.stopAllByTarget(this.restartButtonNode);
      cc.tween(this.restartButtonNode)
        .to(0.05, { scale: 0.94 })
        .to(0.07, { scale: 1.0 })
        .call(() => {
          if (cc.isValid(this.node) && this.onRestartCallback) {
            this.onRestartCallback();
          }
        })
        .start();
    } else if (this.onRestartCallback) {
      this.onRestartCallback();
    }
  }
}
