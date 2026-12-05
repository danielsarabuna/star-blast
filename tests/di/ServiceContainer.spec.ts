import { describe, expect, it } from 'vitest';
import { IDisposable } from '../../assets/scripts/common/lifecycle/IDisposable';
import { Lifetime } from '../../assets/scripts/infrastructure/di/Lifetime';
import { ServiceContainer } from '../../assets/scripts/infrastructure/di/ServiceContainer';
import { createToken } from '../../assets/scripts/infrastructure/di/ServiceToken';

describe('ServiceContainer & ServiceScope', () => {
  it('resolves Singleton and Scoped lifetimes properly', () => {
    const container = new ServiceContainer();
    const tSingleton = createToken<{ id: number }>('Singleton');
    const tScoped = createToken<{ id: number }>('Scoped');

    let counter = 0;
    container
      .register(tSingleton, () => ({ id: ++counter }), Lifetime.Singleton)
      .register(tScoped, () => ({ id: ++counter }), Lifetime.Scoped);

    const scopeA = container.createChildScope();
    const scopeB = container.createChildScope();

    expect(scopeA.resolve(tSingleton)).toBe(scopeB.resolve(tSingleton));
    expect(scopeA.resolve(tScoped)).toBe(scopeA.resolve(tScoped));
    expect(scopeA.resolve(tScoped)).not.toBe(scopeB.resolve(tScoped));
  });

  it('disposes child scope IDisposable instances in reverse LIFO order without affecting root singletons', () => {
    const disposedOrder: string[] = [];
    const makeDisposable = (name: string): IDisposable => ({
      dispose: () => {
        disposedOrder.push(name);
      },
    });

    const tRoot = createToken<IDisposable>('RootService');
    const tFirst = createToken<IDisposable>('FirstScoped');
    const tSecond = createToken<IDisposable>('SecondScoped');

    const root = new ServiceContainer();
    root.register(tRoot, () => makeDisposable('root'), Lifetime.Singleton);

    const levelScope = root.createChildScope((level) => {
      level
        .register(tFirst, () => makeDisposable('first'), Lifetime.Scoped)
        .register(
          tSecond,
          (r) => {
            r.resolve(tFirst);
            r.resolve(tRoot);
            return makeDisposable('second');
          },
          Lifetime.Scoped
        );
    });

    levelScope.resolve(tSecond);
    levelScope.dispose();

    expect(disposedOrder).toEqual(['second', 'first']);
    expect(() => levelScope.resolve(tFirst)).toThrow(
      'Cannot use a disposed ServiceScope'
    );

    const nextLevelScope = root.createChildScope((level) => {
      level.register(tFirst, () => makeDisposable('first-next'), Lifetime.Scoped);
    });
    const fresh = nextLevelScope.resolve(tFirst);
    expect(fresh).toBeDefined();

    nextLevelScope.dispose();
    root.dispose();
    expect(disposedOrder).toEqual(['second', 'first', 'first-next', 'root']);
  });

  it('throws a descriptive error on circular dependencies', () => {
    const tA = createToken<unknown>('ServiceA');
    const tB = createToken<unknown>('ServiceB');

    const container = new ServiceContainer();
    container
      .register(tA, (r) => r.resolve(tB), Lifetime.Singleton)
      .register(tB, (r) => r.resolve(tA), Lifetime.Singleton);

    expect(() => container.resolve(tA)).toThrow(
      'Circular dependency detected: ServiceA -> ServiceB -> ServiceA'
    );
  });

  it('prevents captive dependencies by resolving parent Singleton dependencies from the parent scope', () => {
    const tDep = createToken<{ origin: string }>('Dep');
    const tParentSingleton = createToken<{ dep: { origin: string } }>('ParentSingleton');

    const root = new ServiceContainer();
    root
      .register(tDep, () => ({ origin: 'root' }), Lifetime.Scoped)
      .register(
        tParentSingleton,
        (r) => ({ dep: r.resolve(tDep) }),
        Lifetime.Singleton
      );

    const child = root.createChildScope((c) => {
      c.register(tDep, () => ({ origin: 'child' }), Lifetime.Scoped);
    });

    const resolvedFromChild = child.resolve(tParentSingleton);
    expect(resolvedFromChild.dep.origin).toBe('root');
    expect(child.resolve(tDep).origin).toBe('child');
  });

  it('continues disposing remaining services when one throws and clears cache on re-registration', () => {
    const tLabel = createToken<string>('Label');
    const tFirst = createToken<IDisposable>('First');
    const tBroken = createToken<IDisposable>('Broken');
    const disposed: string[] = [];

    const container = new ServiceContainer();
    container.register(tLabel, () => 'v1', Lifetime.Singleton);
    expect(container.resolve(tLabel)).toBe('v1');
    container.register(tLabel, () => 'v2', Lifetime.Singleton);
    expect(container.resolve(tLabel)).toBe('v2');

    container
      .register(
        tFirst,
        () => ({ dispose: () => disposed.push('first') }),
        Lifetime.Singleton
      )
      .register(
        tBroken,
        () => ({
          dispose: () => {
            disposed.push('broken');
            throw new Error('dispose failure');
          },
        }),
        Lifetime.Singleton
      );

    container.resolve(tFirst);
    container.resolve(tBroken);

    expect(() => container.dispose()).toThrow('dispose failure');
    expect(disposed).toEqual(['broken', 'first']);
  });
});
