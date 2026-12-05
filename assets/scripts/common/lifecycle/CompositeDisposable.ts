import { IDisposable } from './IDisposable';

export class CompositeDisposable implements IDisposable {
  private readonly disposers: Array<() => void> = [];

  public add(disposer: (() => void) | IDisposable): void {
    if (typeof disposer === 'function') {
      this.disposers.push(disposer);
    } else {
      this.disposers.push(() => disposer.dispose());
    }
  }

  public dispose(): void {
    while (this.disposers.length > 0) {
      const fn = this.disposers.pop();
      if (fn) {
        fn();
      }
    }
  }
}
