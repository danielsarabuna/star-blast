const { ccclass, property } = cc._decorator;

@ccclass
export class ResponsiveLayoutController extends cc.Component {
  @property(cc.Canvas)
  public canvas: cc.Canvas | null = null;

  @property(cc.Node)
  public ambientBackdropNode: cc.Node | null = null;

  @property(cc.Node)
  public primaryBgNode: cc.Node | null = null;

  @property(cc.Node)
  public leftSideFadeNode: cc.Node | null = null;

  @property(cc.Node)
  public rightSideFadeNode: cc.Node | null = null;

  @property(cc.Node)
  public safeAreaNode: cc.Node | null = null;

  @property(cc.Node)
  public popupDimmerNode: cc.Node | null = null;

  @property(cc.Float)
  public desktopSafeScale = 0.95;

  private boundResizeHandler: (() => void) | null = null;

  protected onLoad(): void {
    if (!this.canvas) {
      this.canvas = this.getComponent(cc.Canvas);
    }
    this.boundResizeHandler = () => {
      this.applyResponsiveFit();
    };
    cc.view.on('canvas-resize', this.boundResizeHandler);
    this.applyResponsiveFit();
  }

  protected start(): void {
    this.applyResponsiveFit();
  }

  protected onDestroy(): void {
    if (this.boundResizeHandler) {
      cc.view.off('canvas-resize', this.boundResizeHandler);
      this.boundResizeHandler = null;
    }
  }

  public applyResponsiveFit(): void {
    if (!this.canvas) {
      return;
    }

    const frameSize = cc.view.getFrameSize();
    if (frameSize.width <= 0 || frameSize.height <= 0) {
      return;
    }

    const designWidth = this.canvas.designResolution.width;
    const designHeight = this.canvas.designResolution.height;
    if (designWidth <= 0 || designHeight <= 0) {
      return;
    }

    const screenRatio = frameSize.width / frameSize.height;
    const designRatio = designWidth / designHeight;

    if (screenRatio < designRatio) {
      this.canvas.fitWidth = true;
      this.canvas.fitHeight = false;
    } else {
      this.canvas.fitWidth = false;
      this.canvas.fitHeight = true;
    }

    const policy =
      screenRatio < designRatio
        ? cc.ResolutionPolicy.FIXED_WIDTH
        : cc.ResolutionPolicy.FIXED_HEIGHT;
    cc.view.setDesignResolutionSize(designWidth, designHeight, policy);

    const visibleSize = cc.view.getVisibleSize();
    const isWideDesktop = screenRatio > designRatio + 0.08;

    if (this.ambientBackdropNode && cc.isValid(this.ambientBackdropNode)) {
      this.ambientBackdropNode.setContentSize(
        visibleSize.width + 20,
        visibleSize.height + 20
      );
    }

    if (this.primaryBgNode && cc.isValid(this.primaryBgNode)) {
      const portraitCover =
        screenRatio < designRatio
          ? Math.max(1, visibleSize.height / designHeight)
          : 1;
      this.primaryBgNode.setScale(portraitCover);
    }

    if (this.leftSideFadeNode && cc.isValid(this.leftSideFadeNode)) {
      this.leftSideFadeNode.active = isWideDesktop;
      this.leftSideFadeNode.setContentSize(160, designHeight + 20);
      this.leftSideFadeNode.setPosition(-designWidth / 2 + 78, 0);
    }
    if (this.rightSideFadeNode && cc.isValid(this.rightSideFadeNode)) {
      this.rightSideFadeNode.active = isWideDesktop;
      this.rightSideFadeNode.setContentSize(160, designHeight + 20);
      this.rightSideFadeNode.setPosition(designWidth / 2 - 78, 0);
      this.rightSideFadeNode.scaleX = -1;
    }

    if (this.safeAreaNode && cc.isValid(this.safeAreaNode)) {
      this.safeAreaNode.setScale(isWideDesktop ? this.desktopSafeScale : 1.0);
    }

    if (this.popupDimmerNode && cc.isValid(this.popupDimmerNode)) {
      this.popupDimmerNode.setContentSize(
        visibleSize.width + 40,
        visibleSize.height + 40
      );
    }
  }
}
