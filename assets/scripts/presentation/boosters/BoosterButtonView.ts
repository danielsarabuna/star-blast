import { BoosterType } from '../../common/types/BoosterTypes';

const { ccclass, property } = cc._decorator;

const DISABLED_TINT = new cc.Color(136, 130, 152, 255);

@ccclass
export class BoosterButtonView extends cc.Component {
  @property(cc.Label)
  public countLabel: cc.Label | null = null;

  @property(cc.Node)
  public cardBgNode: cc.Node | null = null;

  @property(cc.Node)
  public iconNode: cc.Node | null = null;

  @property(cc.Node)
  public countSlotNode: cc.Node | null = null;

  @property(cc.Node)
  public activeGlowNode: cc.Node | null = null;

  private boosterType: BoosterType = BoosterType.Teleport;
  private count = 0;
  private active = false;
  private locked = false;
  private onClickCallback: ((type: BoosterType) => void) | null = null;

  public configure(
    type: BoosterType,
    onClick: (boosterType: BoosterType) => void
  ): void {
    this.boosterType = type;
    this.onClickCallback = onClick;
    this.node.off(cc.Node.EventType.TOUCH_END, this.onTouchEnd, this);
    this.node.on(cc.Node.EventType.TOUCH_END, this.onTouchEnd, this);
    if (this.activeGlowNode) {
      this.activeGlowNode.active = false;
    }
  }

  public setCount(count: number): void {
    this.count = count;
    if (this.countLabel) {
      this.countLabel.string = String(count);
    }
    this.refreshVisualState();
  }

  public setActiveMode(isActive: boolean): void {
    this.active = isActive;
    this.refreshVisualState();
  }

  public setLocked(isLocked: boolean): void {
    this.locked = isLocked;
  }

  protected onDestroy(): void {
    if (cc.isValid(this.node)) {
      this.node.off(cc.Node.EventType.TOUCH_END, this.onTouchEnd, this);
      cc.Tween.stopAllByTarget(this.node);
    }
    if (this.iconNode && cc.isValid(this.iconNode)) {
      cc.Tween.stopAllByTarget(this.iconNode);
    }
  }

  private onTouchEnd(event: cc.Event.EventTouch): void {
    event.stopPropagation();
    if (this.locked || this.count <= 0 || !this.onClickCallback) {
      return;
    }
    this.onClickCallback(this.boosterType);
    if (this.iconNode && cc.isValid(this.iconNode)) {
      cc.Tween.stopAllByTarget(this.iconNode);
      cc.tween(this.iconNode)
        .to(0.06, { scale: 0.88 }, { easing: 'quadOut' })
        .to(0.12, { scale: 1.0 }, { easing: 'backOut' })
        .start();
    }
  }

  private refreshVisualState(): void {
    const disabled = this.count <= 0;
    const tint = disabled ? DISABLED_TINT : cc.Color.WHITE;

    this.node.opacity = disabled ? 220 : 255;
    if (this.cardBgNode) {
      this.cardBgNode.color = tint;
    }
    if (this.iconNode) {
      this.iconNode.color = tint;
    }
    if (this.countSlotNode) {
      this.countSlotNode.color = tint;
    }
    if (this.countLabel) {
      this.countLabel.node.color = disabled
        ? new cc.Color(188, 182, 204, 255)
        : cc.Color.WHITE;
    }

    cc.Tween.stopAllByTarget(this.node);
    if (this.active && !disabled) {
      this.node.setScale(1.06);
      cc.tween(this.node)
        .repeatForever(
          cc
            .tween()
            .to(0.42, { scale: 1.1 }, { easing: 'sineInOut' })
            .to(0.42, { scale: 1.03 }, { easing: 'sineInOut' })
        )
        .start();
    } else {
      this.node.setScale(1.0);
    }

    if (this.activeGlowNode) {
      this.activeGlowNode.active = this.active && !disabled;
    }
  }
}
