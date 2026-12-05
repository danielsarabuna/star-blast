import { AbortToken, runTween, stopTweensOnTarget } from '../common/AbortToken';
import { SpriteCatalog } from '../common/SpriteCatalog';

const { ccclass } = cc._decorator;

const MAX_POOLED_SPRITES = 120;
const MAX_POOLED_LABELS = 16;

interface SpriteEffectOptions {
  readonly frame: cc.SpriteFrame;
  readonly color: cc.Color;
  readonly width: number;
  readonly height: number;
  readonly x: number;
  readonly y: number;
  readonly scale?: number;
  readonly opacity?: number;
}

@ccclass
export class VfxController extends cc.Component {
  private catalog: SpriteCatalog | null = null;
  private readonly spritePool: cc.NodePool = new cc.NodePool();
  private readonly labelPool: cc.NodePool = new cc.NodePool();
  private readonly activeSprites = new Set<cc.Node>();
  private readonly activeLabels = new Set<cc.Node>();

  public bind(catalog: SpriteCatalog): void {
    this.catalog = catalog;
  }

  public clearAll(): void {
    Array.from(this.activeSprites).forEach((node) => this.releaseSpriteNode(node));
    Array.from(this.activeLabels).forEach((node) => this.releaseLabelNode(node));
  }

  protected onDestroy(): void {
    this.clearAll();
    this.spritePool.clear();
    this.labelPool.clear();
  }

  public playTilePopBurst(
    pos: { x: number; y: number },
    color: cc.Color,
    token: AbortToken,
    dropletCount = 5
  ): void {
    if (!this.catalog || !this.catalog.glowCircle || token.isAborted) {
      return;
    }

    const glowFrame = this.catalog.glowCircle;
    this.playSpriteEffect(
      {
        frame: glowFrame,
        color,
        width: 88,
        height: 88,
        x: pos.x,
        y: pos.y,
        scale: 0.45,
        opacity: 210,
      },
      (t) => t.to(0.22, { scale: 1.35, opacity: 0 }, { easing: 'quadOut' }),
      token
    );

    for (let i = 0; i < dropletCount; i++) {
      const angle = (Math.PI * 2 * i) / dropletCount + (i % 2 === 0 ? 0.2 : -0.15);
      const dist = 34 + (i % 3) * 18;
      const targetX = pos.x + Math.cos(angle) * dist;
      const targetY = pos.y + Math.sin(angle) * dist;

      this.playSpriteEffect(
        {
          frame: glowFrame,
          color,
          width: 26,
          height: 26,
          x: pos.x,
          y: pos.y,
          opacity: 240,
        },
        (t) =>
          t.to(
            0.26,
            { x: targetX, y: targetY, scale: 0.15, opacity: 0 },
            { easing: 'cubicOut' }
          ),
        token
      );
    }
  }

  public playSuperSpawnFlash(
    pos: { x: number; y: number },
    token: AbortToken
  ): void {
    if (!this.catalog || !this.catalog.shockwaveRing || !this.catalog.glowCircle) {
      return;
    }

    this.playSpriteEffect(
      {
        frame: this.catalog.shockwaveRing,
        color: new cc.Color(255, 240, 140, 255),
        width: 150,
        height: 150,
        x: pos.x,
        y: pos.y,
        scale: 1.4,
        opacity: 220,
      },
      (t) =>
        t
          .to(0.14, { scale: 0.35, opacity: 255 }, { easing: 'quadIn' })
          .to(0.16, { scale: 1.5, opacity: 0 }, { easing: 'quadOut' }),
      token
    );

    this.playSpriteEffect(
      {
        frame: this.catalog.glowCircle,
        color: new cc.Color(255, 255, 220, 255),
        width: 140,
        height: 140,
        x: pos.x,
        y: pos.y,
        scale: 0.3,
        opacity: 240,
      },
      (t) => t.to(0.28, { scale: 1.6, opacity: 0 }, { easing: 'expoOut' }),
      token
    );
  }

  public playRocketBeam(
    pos: { x: number; y: number },
    horizontal: boolean,
    boardWidth: number,
    boardHeight: number,
    token: AbortToken
  ): void {
    if (!this.catalog || !this.catalog.whitePixel || !this.catalog.glowCircle) {
      return;
    }

    const length = horizontal ? boardWidth + 120 : boardHeight + 120;
    const targetProps = horizontal
      ? { width: length, height: 10, opacity: 0 }
      : { width: 10, height: length, opacity: 0 };

    this.playSpriteEffect(
      {
        frame: this.catalog.whitePixel,
        color: new cc.Color(255, 220, 95, 255),
        width: horizontal ? 40 : 44,
        height: horizontal ? 44 : 40,
        x: pos.x,
        y: pos.y,
        opacity: 245,
      },
      (t) => t.to(0.24, targetProps, { easing: 'cubicOut' }),
      token
    );

    for (const dir of [-1, 1]) {
      const endX = horizontal ? pos.x + dir * (boardWidth * 0.6) : pos.x;
      const endY = horizontal ? pos.y : pos.y + dir * (boardHeight * 0.6);
      this.playSpriteEffect(
        {
          frame: this.catalog.glowCircle,
          color: new cc.Color(255, 255, 220, 255),
          width: 84,
          height: 84,
          x: pos.x,
          y: pos.y,
        },
        (t) =>
          t.to(
            0.22,
            { x: endX, y: endY, scale: 0.4, opacity: 0 },
            { easing: 'cubicOut' }
          ),
        token
      );
    }
  }

  public playBombShockwave(
    pos: { x: number; y: number },
    radiusPx: number,
    token: AbortToken
  ): void {
    if (!this.catalog || !this.catalog.shockwaveRing || !this.catalog.glowCircle) {
      return;
    }

    this.playSpriteEffect(
      {
        frame: this.catalog.shockwaveRing,
        color: new cc.Color(255, 165, 64, 255),
        width: radiusPx * 2,
        height: radiusPx * 2,
        x: pos.x,
        y: pos.y,
        scale: 0.2,
      },
      (t) => t.to(0.28, { scale: 1.25, opacity: 0 }, { easing: 'expoOut' }),
      token
    );

    this.playSpriteEffect(
      {
        frame: this.catalog.glowCircle,
        color: new cc.Color(255, 235, 160, 255),
        width: radiusPx * 1.5,
        height: radiusPx * 1.5,
        x: pos.x,
        y: pos.y,
        scale: 0.3,
        opacity: 240,
      },
      (t) => t.to(0.24, { scale: 1.15, opacity: 0 }, { easing: 'quadOut' }),
      token
    );
  }

  public playMegaBombFlash(
    pos: { x: number; y: number },
    boardWidth: number,
    boardHeight: number,
    token: AbortToken
  ): void {
    if (!this.catalog || !this.catalog.whitePixel || !this.catalog.shockwaveRing) {
      return;
    }

    this.playSpriteEffect(
      {
        frame: this.catalog.whitePixel,
        color: new cc.Color(255, 248, 225, 255),
        width: boardWidth + 40,
        height: boardHeight + 40,
        x: 0,
        y: 0,
        opacity: 215,
      },
      (t) => t.to(0.38, { opacity: 0 }, { easing: 'expoOut' }),
      token
    );

    this.playSpriteEffect(
      {
        frame: this.catalog.shockwaveRing,
        color: new cc.Color(255, 196, 86, 255),
        width: boardWidth * 1.4,
        height: boardWidth * 1.4,
        x: pos.x,
        y: pos.y,
        scale: 0.15,
      },
      (t) => t.to(0.38, { scale: 1.35, opacity: 0 }, { easing: 'expoOut' }),
      token
    );
  }

  public playTeleportHalo(
    posA: { x: number; y: number },
    posB: { x: number; y: number },
    token: AbortToken
  ): void {
    if (!this.catalog || !this.catalog.shockwaveRing) {
      return;
    }

    for (const pos of [posA, posB]) {
      this.playSpriteEffect(
        {
          frame: this.catalog.shockwaveRing,
          color: new cc.Color(215, 110, 255, 255),
          width: 140,
          height: 140,
          x: pos.x,
          y: pos.y,
          scale: 0.4,
          opacity: 240,
        },
        (t) => t.to(0.28, { scale: 1.25, opacity: 0 }, { easing: 'quadOut' }),
        token
      );
    }
  }

  public playFloatingScore(
    pos: { x: number; y: number },
    scoreDelta: number,
    token: AbortToken
  ): void {
    if (scoreDelta <= 0 || token.isAborted) {
      return;
    }

    const labelNode = this.acquireLabelNode();
    labelNode.setPosition(pos.x, pos.y + 10);
    labelNode.zIndex = 200;
    labelNode.opacity = 255;
    labelNode.setScale(0.6);

    const label = labelNode.getComponent(cc.Label);
    if (label) {
      label.string = `+${scoreDelta}`;
      label.fontSize = scoreDelta >= 40 ? 54 : 42;
      label.lineHeight = label.fontSize + 8;
      if (this.catalog && this.catalog.gameFont) {
        label.font = this.catalog.gameFont;
        label.useSystemFont = false;
      }
    }

    labelNode.color =
      scoreDelta >= 40
        ? new cc.Color(255, 224, 72, 255)
        : new cc.Color(255, 255, 255, 255);

    runTween(
      labelNode,
      (t) =>
        t
          .to(0.14, { scale: 1.12, y: pos.y + 38 }, { easing: 'backOut' })
          .to(0.42, { scale: 1.0, y: pos.y + 105, opacity: 0 }, { easing: 'quadIn' }),
      token
    ).then(() => {
      if (!token.isAborted) {
        this.releaseLabelNode(labelNode);
      }
    });
  }

  private playSpriteEffect(
    opts: SpriteEffectOptions,
    build: (t: cc.Tween) => cc.Tween,
    token: AbortToken
  ): void {
    if (token.isAborted) {
      return;
    }
    const node = this.acquireSpriteNode(opts);
    runTween(node, build, token).then(() => {
      if (!token.isAborted) {
        this.releaseSpriteNode(node);
      }
    });
  }

  private acquireSpriteNode(opts: SpriteEffectOptions): cc.Node {
    let node: cc.Node | null =
      this.spritePool.size() > 0 ? this.spritePool.get() : null;
    if (!node || !cc.isValid(node, true)) {
      node = new cc.Node('VfxSprite');
      const sp = node.addComponent(cc.Sprite);
      sp.sizeMode = cc.Sprite.SizeMode.CUSTOM;
    }

    node.parent = this.node;
    node.setContentSize(opts.width, opts.height);
    node.setPosition(opts.x, opts.y);
    node.setScale(opts.scale !== undefined ? opts.scale : 1);
    node.opacity = opts.opacity !== undefined ? opts.opacity : 255;
    node.angle = 0;
    node.color = opts.color;

    const sprite = node.getComponent(cc.Sprite);
    if (sprite) {
      sprite.spriteFrame = opts.frame;
      sprite.srcBlendFactor = cc.macro.BlendFactor.SRC_ALPHA;
      sprite.dstBlendFactor = cc.macro.BlendFactor.ONE;
    }

    this.activeSprites.add(node);
    return node;
  }

  private releaseSpriteNode(node: cc.Node): void {
    if (!this.activeSprites.delete(node)) {
      return;
    }
    stopTweensOnTarget(node);
    if (!cc.isValid(node, true)) {
      return;
    }
    if (cc.isValid(this, true) && this.spritePool.size() < MAX_POOLED_SPRITES) {
      this.spritePool.put(node);
    } else {
      node.destroy();
    }
  }

  private acquireLabelNode(): cc.Node {
    let node: cc.Node | null =
      this.labelPool.size() > 0 ? this.labelPool.get() : null;
    if (!node || !cc.isValid(node, true)) {
      node = new cc.Node('FloatingScore');
      node.addComponent(cc.Label);
      const outline = node.addComponent(cc.LabelOutline);
      outline.color = new cc.Color(15, 25, 65, 255);
      outline.width = 4;
    }

    node.parent = this.node;
    this.activeLabels.add(node);
    return node;
  }

  private releaseLabelNode(node: cc.Node): void {
    if (!this.activeLabels.delete(node)) {
      return;
    }
    stopTweensOnTarget(node);
    if (!cc.isValid(node, true)) {
      return;
    }
    if (cc.isValid(this, true) && this.labelPool.size() < MAX_POOLED_LABELS) {
      this.labelPool.put(node);
    } else {
      node.destroy();
    }
  }
}
