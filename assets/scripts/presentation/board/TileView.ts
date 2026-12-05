import { TileKind, TileModel } from '../../common/types/TileTypes';
import { stopTweensOnTarget } from '../common/AbortToken';
import { IPoolableView } from '../common/CocosNodePool';

const { ccclass, property } = cc._decorator;

@ccclass
export class TileView extends cc.Component implements IPoolableView {
  @property(cc.Sprite)
  public iconSprite: cc.Sprite | null = null;

  @property(cc.Node)
  public superGlowNode: cc.Node | null = null;

  private model: TileModel | null = null;
  private isTeleportSelected = false;

  public configure(
    model: TileModel,
    spriteFrame: cc.SpriteFrame | null,
    tileWidth: number,
    tileHeight: number
  ): void {
    this.model = model;
    this.isTeleportSelected = false;
    this.node.setContentSize(tileWidth, tileHeight);
    this.node.setScale(1, 1);
    this.node.opacity = 255;
    this.node.angle = 0;

    if (this.iconSprite) {
      if (spriteFrame) {
        this.iconSprite.spriteFrame = spriteFrame;
      }
      this.iconSprite.node.setContentSize(tileWidth, tileHeight);
      this.iconSprite.node.color = cc.Color.WHITE;
      this.iconSprite.node.y = 0;
    }

    if (model.kind === TileKind.Super) {
      this.startSuperIdlePulse();
    } else {
      this.stopVisualPulse();
    }
  }

  public setTeleportSelected(selected: boolean): void {
    if (this.isTeleportSelected === selected) {
      return;
    }
    this.isTeleportSelected = selected;
    if (!this.iconSprite) {
      return;
    }
    cc.Tween.stopAllByTarget(this.iconSprite.node);

    if (selected) {
      this.iconSprite.node.setScale(1.12);
      cc.tween(this.iconSprite.node)
        .repeatForever(
          cc
            .tween()
            .to(0.32, { scale: 1.18 }, { easing: 'sineInOut' })
            .to(0.32, { scale: 1.07 }, { easing: 'sineInOut' })
        )
        .start();
    } else {
      this.iconSprite.node.setScale(1);
      if (this.model && this.model.kind === TileKind.Super) {
        this.startSuperIdlePulse();
      }
    }
  }

  public resetForPool(): void {
    this.model = null;
    this.isTeleportSelected = false;
    stopTweensOnTarget(this.node);
    if (this.iconSprite && cc.isValid(this.iconSprite.node)) {
      cc.Tween.stopAllByTarget(this.iconSprite.node);
      this.iconSprite.node.setScale(1);
      this.iconSprite.node.y = 0;
      this.iconSprite.node.color = cc.Color.WHITE;
    }
    if (this.superGlowNode && cc.isValid(this.superGlowNode)) {
      cc.Tween.stopAllByTarget(this.superGlowNode);
      this.superGlowNode.active = false;
      this.superGlowNode.opacity = 165;
      this.superGlowNode.setScale(1);
    }
    this.node.setScale(1, 1);
    this.node.opacity = 255;
    this.node.angle = 0;
    this.node.zIndex = 0;
  }

  protected onDestroy(): void {
    if (cc.isValid(this.node)) {
      stopTweensOnTarget(this.node);
    }
    if (this.iconSprite && cc.isValid(this.iconSprite.node)) {
      cc.Tween.stopAllByTarget(this.iconSprite.node);
    }
    if (this.superGlowNode && cc.isValid(this.superGlowNode)) {
      cc.Tween.stopAllByTarget(this.superGlowNode);
    }
  }

  private startSuperIdlePulse(): void {
    if (this.iconSprite) {
      cc.Tween.stopAllByTarget(this.iconSprite.node);
      this.iconSprite.node.setScale(1.03);
      cc.tween(this.iconSprite.node)
        .repeatForever(
          cc
            .tween()
            .to(0.52, { scale: 1.09 }, { easing: 'sineInOut' })
            .to(0.52, { scale: 1.01 }, { easing: 'sineInOut' })
        )
        .start();
    }
    if (this.superGlowNode) {
      cc.Tween.stopAllByTarget(this.superGlowNode);
      this.superGlowNode.active = true;
      this.superGlowNode.opacity = 140;
      this.superGlowNode.setScale(0.95);
      cc.tween(this.superGlowNode)
        .repeatForever(
          cc
            .tween()
            .to(0.52, { opacity: 225, scale: 1.12 }, { easing: 'sineInOut' })
            .to(0.52, { opacity: 120, scale: 0.92 }, { easing: 'sineInOut' })
        )
        .start();
    }
  }

  private stopVisualPulse(): void {
    if (this.iconSprite) {
      cc.Tween.stopAllByTarget(this.iconSprite.node);
      this.iconSprite.node.setScale(1);
    }
    if (this.superGlowNode) {
      cc.Tween.stopAllByTarget(this.superGlowNode);
      this.superGlowNode.active = false;
    }
  }
}
