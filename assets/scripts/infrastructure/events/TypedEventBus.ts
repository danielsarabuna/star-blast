import { IEventBus, Unsubscribe } from '../../common/events/IEventBus';
import { IDisposable } from '../../common/lifecycle/IDisposable';

type AnyHandler = (payload: unknown) => void;

interface SubscriptionEntry {
  readonly fn: AnyHandler;
}

export class TypedEventBus<TEventMap>
  implements IEventBus<TEventMap>, IDisposable
{
  private readonly listeners = new Map<
    keyof TEventMap,
    Set<SubscriptionEntry>
  >();

  public subscribe<K extends keyof TEventMap>(
    event: K,
    handler: (payload: TEventMap[K]) => void
  ): Unsubscribe {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set<SubscriptionEntry>();
      this.listeners.set(event, set);
    }
    const entry: SubscriptionEntry = { fn: handler as AnyHandler };
    set.add(entry);

    return () => {
      const current = this.listeners.get(event);
      if (current === set) {
        current.delete(entry);
      }
    };
  }

  public publish<K extends keyof TEventMap>(event: K, payload: TEventMap[K]): void {
    const set = this.listeners.get(event);
    if (!set || set.size === 0) {
      return;
    }
    const snapshot = Array.from(set);
    for (const entry of snapshot) {
      if (this.listeners.get(event) === set && set.has(entry)) {
        entry.fn(payload);
      }
    }
  }

  public dispose(): void {
    this.listeners.clear();
  }
}
