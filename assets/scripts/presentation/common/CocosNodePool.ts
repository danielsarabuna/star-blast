import { stopTweensOnTarget } from './AbortToken';

export interface IPoolableView {
  readonly node: cc.Node;
  resetForPool(): void;
}

export class CocosNodePool<T extends cc.Component & IPoolableView> {
  private readonly pool: cc.NodePool = new cc.NodePool();

  constructor(
    private readonly prefab: cc.Prefab,
    private readonly componentCtor: { prototype: T }
  ) {}

  public preallocate(count: number): void {
    for (let i = 0; i < count; i++) {
      const node = cc.instantiate(this.prefab);
      const comp = node.getComponent(this.componentCtor);
      if (comp) {
        comp.resetForPool();
      }
      this.pool.put(node);
    }
  }

  public acquire(): T {
    let node: cc.Node | null = this.pool.size() > 0 ? this.pool.get() : null;
    if (!node || !cc.isValid(node, true)) {
      node = cc.instantiate(this.prefab);
    }
    const comp = node.getComponent(this.componentCtor);
    if (!comp) {
      throw new Error('Pooled prefab does not contain expected component');
    }
    comp.resetForPool();
    return comp;
  }

  public release(view: T): void {
    if (!view || !cc.isValid(view.node, true)) {
      return;
    }
    stopTweensOnTarget(view.node);
    view.resetForPool();
    this.pool.put(view.node);
  }

  public clear(): void {
    this.pool.clear();
  }
}
