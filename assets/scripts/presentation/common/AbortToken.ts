export class AbortToken {
  private aborted = false;
  private readonly listeners: Array<() => void> = [];

  public get isAborted(): boolean {
    return this.aborted;
  }

  public onAbort(listener: () => void): () => void {
    if (this.aborted) {
      listener();
      return () => undefined;
    }
    this.listeners.push(listener);
    return () => {
      const idx = this.listeners.indexOf(listener);
      if (idx >= 0) {
        this.listeners.splice(idx, 1);
      }
    };
  }

  public abort(): void {
    if (this.aborted) {
      return;
    }
    this.aborted = true;
    while (this.listeners.length > 0) {
      const fn = this.listeners.pop();
      if (fn) {
        fn();
      }
    }
  }
}

const activeTargetSettlers = new WeakMap<cc.Node, Set<() => void>>();

function registerTargetSettler(target: cc.Node, settler: () => void): void {
  let set = activeTargetSettlers.get(target);
  if (!set) {
    set = new Set<() => void>();
    activeTargetSettlers.set(target, set);
  }
  set.add(settler);
}

function unregisterTargetSettler(target: cc.Node, settler: () => void): void {
  const set = activeTargetSettlers.get(target);
  if (!set) {
    return;
  }
  set.delete(settler);
  if (set.size === 0) {
    activeTargetSettlers.delete(target);
  }
}

export function stopTweensOnTarget(target: cc.Node): void {
  const set = activeTargetSettlers.get(target);
  if (set) {
    activeTargetSettlers.delete(target);
    for (const settle of Array.from(set)) {
      settle();
    }
  }
  if (cc.isValid(target)) {
    cc.Tween.stopAllByTarget(target);
  }
}

export function runTween(
  target: cc.Node,
  build: (t: cc.Tween) => cc.Tween,
  token: AbortToken
): Promise<void> {
  if (token.isAborted || !cc.isValid(target, true)) {
    return Promise.resolve();
  }

  return new Promise<void>((resolve) => {
    let settled = false;
    let unregister: () => void = () => undefined;

    const finish = (): void => {
      if (settled) {
        return;
      }
      settled = true;
      unregisterTargetSettler(target, finish);
      unregister();
      resolve();
    };

    registerTargetSettler(target, finish);
    unregister = token.onAbort(() => {
      stopTweensOnTarget(target);
    });

    build(cc.tween(target)).call(finish).start();
  });
}

export function delaySeconds(seconds: number, token: AbortToken): Promise<void> {
  if (seconds <= 0 || token.isAborted) {
    return Promise.resolve();
  }
  const timerTarget = { t: 0 };
  return new Promise<void>((resolve) => {
    let settled = false;
    let unregister: () => void = () => undefined;

    const finish = (): void => {
      if (settled) {
        return;
      }
      settled = true;
      unregister();
      resolve();
    };

    unregister = token.onAbort(() => {
      cc.Tween.stopAllByTarget(timerTarget);
      finish();
    });

    cc.tween(timerTarget).delay(seconds).call(finish).start();
  });
}
