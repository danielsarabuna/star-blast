import { AppEventMap } from '../../common/events/AppEventMap';
import { IEventSubscriber } from '../../common/events/IEventBus';
import { CompositeDisposable } from '../../common/lifecycle/CompositeDisposable';
import { AbortToken } from '../common/AbortToken';

const { ccclass, property } = cc._decorator;

@ccclass
export class HudView extends cc.Component {
  @property(cc.Label)
  public movesLabel: cc.Label | null = null;

  @property(cc.Node)
  public movesOrbNode: cc.Node | null = null;

  @property(cc.Label)
  public scoreValueLabel: cc.Label | null = null;

  private disposables = new CompositeDisposable();
  private displayedScore = 0;
  private targetScore = 0;
  private lastMovesLeft = 0;
  private scoreTweenTarget = { value: 0 };

  public bind(events: IEventSubscriber<AppEventMap>, abortToken: AbortToken): void {
    this.disposables.dispose();
    this.disposables = new CompositeDisposable();

    this.disposables.add(
      abortToken.onAbort(() => {
        cc.Tween.stopAllByTarget(this.scoreTweenTarget);
        if (this.movesOrbNode && cc.isValid(this.movesOrbNode)) {
          cc.Tween.stopAllByTarget(this.movesOrbNode);
          this.movesOrbNode.setScale(1);
        }
      })
    );

    this.disposables.add(
      events.subscribe('LevelStarted', (ev) => {
        this.applyImmediate(
          ev.progress.score,
          ev.progress.targetScore,
          ev.progress.movesLeft
        );
      })
    );
  }

  public updateProgress(score: number, targetScore: number, movesLeft: number): void {
    this.targetScore = targetScore;

    if (movesLeft !== this.lastMovesLeft) {
      this.lastMovesLeft = movesLeft;
      if (this.movesLabel) {
        this.movesLabel.string = String(movesLeft);
      }
      this.pulseMovesOrb();
    }

    if (score !== this.displayedScore) {
      cc.Tween.stopAllByTarget(this.scoreTweenTarget);
      this.scoreTweenTarget.value = this.displayedScore;
      cc.tween(this.scoreTweenTarget)
        .to(
          0.24,
          { value: score },
          {
            easing: 'cubicOut',
            progress: (start: number, end: number, _current: number, ratio: number) => {
              const interpolated = start + (end - start) * ratio;
              const val = Math.round(interpolated);
              this.displayedScore = val;
              if (this.scoreValueLabel && cc.isValid(this.scoreValueLabel.node)) {
                this.scoreValueLabel.string = `${val}/${this.targetScore}`;
              }
              return interpolated;
            },
          }
        )
        .call(() => {
          this.displayedScore = score;
          if (this.scoreValueLabel && cc.isValid(this.scoreValueLabel.node)) {
            this.scoreValueLabel.string = `${score}/${this.targetScore}`;
          }
        })
        .start();
    }
  }

  protected onDestroy(): void {
    cc.Tween.stopAllByTarget(this.scoreTweenTarget);
    if (this.movesOrbNode && cc.isValid(this.movesOrbNode)) {
      cc.Tween.stopAllByTarget(this.movesOrbNode);
    }
    this.disposables.dispose();
  }

  private applyImmediate(score: number, targetScore: number, movesLeft: number): void {
    cc.Tween.stopAllByTarget(this.scoreTweenTarget);
    this.displayedScore = score;
    this.targetScore = targetScore;
    this.lastMovesLeft = movesLeft;
    if (this.movesLabel) {
      this.movesLabel.string = String(movesLeft);
    }
    if (this.scoreValueLabel) {
      this.scoreValueLabel.string = `${score}/${targetScore}`;
    }
    if (this.movesOrbNode) {
      this.movesOrbNode.setScale(1);
    }
  }

  private pulseMovesOrb(): void {
    if (!this.movesOrbNode || !cc.isValid(this.movesOrbNode)) {
      return;
    }
    cc.Tween.stopAllByTarget(this.movesOrbNode);
    this.movesOrbNode.setScale(1);
    cc.tween(this.movesOrbNode)
      .to(0.09, { scale: 1.15 }, { easing: 'quadOut' })
      .to(0.14, { scale: 1.0 }, { easing: 'backOut' })
      .start();
  }
}
