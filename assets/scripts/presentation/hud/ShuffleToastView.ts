import { AbortToken, runTween, stopTweensOnTarget } from '../common/AbortToken';
import { UI_TEXT } from '../common/UiText';

const { ccclass, property } = cc._decorator;

@ccclass
export class ShuffleToastView extends cc.Component {
  @property(cc.Label)
  public messageLabel: cc.Label | null = null;

  private showVersion = 0;

  public show(shuffleNumber: number, maxShuffles: number, token: AbortToken): void {
    const version = ++this.showVersion;
    if (this.messageLabel) {
      this.messageLabel.string = UI_TEXT.shuffleBanner(shuffleNumber, maxShuffles);
    }
    stopTweensOnTarget(this.node);
    this.node.active = true;
    this.node.opacity = 0;
    this.node.setScale(0.75);

    runTween(
      this.node,
      (t) =>
        t
          .to(0.18, { opacity: 255, scale: 1.05 }, { easing: 'backOut' })
          .to(0.08, { scale: 1.0 }, { easing: 'sineOut' })
          .delay(0.75)
          .to(0.22, { opacity: 0, scale: 0.9 }, { easing: 'quadIn' }),
      token
    ).then(() => {
      if (
        version === this.showVersion &&
        !token.isAborted &&
        cc.isValid(this.node, true)
      ) {
        this.node.active = false;
      }
    });
  }

  public hideImmediate(): void {
    this.showVersion += 1;
    stopTweensOnTarget(this.node);
    this.node.active = false;
  }

  protected onDestroy(): void {
    this.showVersion += 1;
    stopTweensOnTarget(this.node);
  }
}
