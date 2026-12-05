import { IDisposable, isDisposable } from '../../common/lifecycle/IDisposable';
import { assertNever } from '../../common/types/AssertNever';
import {
  IServiceRegistry,
  IServiceResolver,
  IServiceScope,
  ServiceFactory,
} from './IContainer';
import { Lifetime } from './Lifetime';
import { ServiceToken } from './ServiceToken';

interface ServiceRegistration<T> {
  readonly factory: ServiceFactory<T>;
  readonly lifetime: Lifetime;
  readonly owner: ServiceScope;
}

export class ServiceScope implements IServiceRegistry, IServiceScope {
  private readonly registrations = new Map<symbol, ServiceRegistration<unknown>>();
  private readonly instances = new Map<symbol, unknown>();
  private readonly ownedDisposables: IDisposable[] = [];
  private disposed = false;

  constructor(private readonly parent: ServiceScope | null = null) {}

  public register<T>(
    token: ServiceToken<T>,
    factory: ServiceFactory<T>,
    lifetime: Lifetime = Lifetime.Singleton
  ): this {
    this.ensureNotDisposed();
    this.instances.delete(token.id);
    this.registrations.set(token.id, {
      factory: factory as ServiceFactory<unknown>,
      lifetime,
      owner: this,
    });
    return this;
  }

  public resolve<T>(token: ServiceToken<T>): T {
    return this.resolveInternal(token, []);
  }

  public createChildScope(
    configure?: (registry: IServiceRegistry) => void
  ): IServiceScope {
    this.ensureNotDisposed();
    const child = new ServiceScope(this);
    if (configure) {
      configure(child);
    }
    return child;
  }

  public dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;

    let firstError: unknown = null;
    while (this.ownedDisposables.length > 0) {
      const disposable = this.ownedDisposables.pop();
      if (!disposable) {
        continue;
      }
      try {
        disposable.dispose();
      } catch (err) {
        if (firstError === null) {
          firstError = err;
        }
      }
    }
    this.instances.clear();

    if (firstError !== null) {
      throw firstError;
    }
  }

  private resolveInternal<T>(
    token: ServiceToken<T>,
    stack: Array<ServiceToken<unknown>>
  ): T {
    this.ensureNotDisposed();

    for (const active of stack) {
      if (active.id === token.id) {
        const chain = stack
          .map((t) => t.name)
          .concat(token.name)
          .join(' -> ');
        throw new Error(`Circular dependency detected: ${chain}`);
      }
    }

    if (this.instances.has(token.id)) {
      return this.instances.get(token.id) as T;
    }

    const registration = this.findRegistration(token.id);
    if (registration === null) {
      throw new Error(`Service not registered: ${token.name}`);
    }

    if (
      registration.lifetime === Lifetime.Singleton &&
      registration.owner.instances.has(token.id)
    ) {
      return registration.owner.instances.get(token.id) as T;
    }

    const nextStack = stack.concat(token as ServiceToken<unknown>);
    const dependencyScope =
      registration.lifetime === Lifetime.Singleton ? registration.owner : this;
    const nestedResolver: IServiceResolver = {
      resolve: <U>(depToken: ServiceToken<U>): U =>
        dependencyScope.resolveInternal(depToken, nextStack),
    };

    const created = registration.factory(nestedResolver) as T;

    switch (registration.lifetime) {
      case Lifetime.Singleton:
        registration.owner.storeInstance(token.id, created);
        break;
      case Lifetime.Scoped:
        this.storeInstance(token.id, created);
        break;
      default:
        assertNever(registration.lifetime);
    }

    return created;
  }

  private findRegistration(id: symbol): ServiceRegistration<unknown> | null {
    const local = this.registrations.get(id);
    if (local) {
      return local;
    }
    if (this.parent !== null) {
      return this.parent.findRegistration(id);
    }
    return null;
  }

  private storeInstance(id: symbol, instance: unknown): void {
    this.instances.set(id, instance);
    if (isDisposable(instance)) {
      this.ownedDisposables.push(instance);
    }
  }

  private ensureNotDisposed(): void {
    if (this.disposed) {
      throw new Error('Cannot use a disposed ServiceScope');
    }
  }
}

export class ServiceContainer extends ServiceScope {
  constructor() {
    super(null);
  }
}
