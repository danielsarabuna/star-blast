import { describe, expect, it } from 'vitest';
import { CompositeDisposable } from '../../assets/scripts/common/lifecycle/CompositeDisposable';
import { TypedEventBus } from '../../assets/scripts/infrastructure/events/TypedEventBus';

interface TestEvents {
  Ping: { value: number };
  Done: { ok: boolean };
}

describe('TypedEventBus & CompositeDisposable', () => {
  it('delivers typed payloads, supports safe unsubscribe during publish, and clears on dispose', () => {
    const bus = new TypedEventBus<TestEvents>();
    const received: number[] = [];

    let unsubFirst: (() => void) | null = null;
    unsubFirst = bus.subscribe('Ping', (ev) => {
      received.push(ev.value);
      if (unsubFirst) {
        unsubFirst();
      }
    });
    bus.subscribe('Ping', (ev) => {
      received.push(ev.value * 10);
    });

    bus.publish('Ping', { value: 2 });
    bus.publish('Ping', { value: 3 });

    expect(received).toEqual([2, 20, 30]);

    bus.dispose();
    bus.publish('Ping', { value: 4 });
    expect(received).toEqual([2, 20, 30]);
  });

  it('disposes registered callbacks and IDisposables in reverse LIFO order', () => {
    const order: string[] = [];
    const bag = new CompositeDisposable();
    bag.add(() => order.push('fn-1'));
    bag.add({ dispose: () => order.push('obj-2') });
    bag.add(() => order.push('fn-3'));

    bag.dispose();
    bag.dispose();

    expect(order).toEqual(['fn-3', 'obj-2', 'fn-1']);
  });

  it('skips handlers unsubscribed or cleared by dispose during publish and allows duplicate handler references', () => {
    const bus = new TypedEventBus<TestEvents>();
    const calls: string[] = [];

    let unsubSecond: (() => void) | null = null;
    bus.subscribe('Ping', () => {
      calls.push('first');
      if (unsubSecond) {
        unsubSecond();
      }
    });
    unsubSecond = bus.subscribe('Ping', () => {
      calls.push('second');
    });

    bus.publish('Ping', { value: 1 });
    expect(calls).toEqual(['first']);

    const shared = (): void => {
      calls.push('shared');
    };
    const unsubA = bus.subscribe('Done', shared);
    bus.subscribe('Done', shared);
    unsubA();

    bus.publish('Done', { ok: true });
    expect(calls).toEqual(['first', 'shared']);

    const afterDispose: string[] = [];
    bus.subscribe('Done', () => {
      afterDispose.push('trigger');
      bus.dispose();
    });
    bus.subscribe('Done', () => {
      afterDispose.push('must-not-run');
    });

    bus.publish('Done', { ok: false });
    expect(afterDispose).toEqual(['trigger']);
  });
});
