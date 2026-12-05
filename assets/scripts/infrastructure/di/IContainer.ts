import { IDisposable } from '../../common/lifecycle/IDisposable';
import { Lifetime } from './Lifetime';
import { ServiceToken } from './ServiceToken';

export type ServiceFactory<T> = (resolver: IServiceResolver) => T;

export interface IServiceResolver {
  resolve<T>(token: ServiceToken<T>): T;
}

export interface IServiceRegistry {
  register<T>(
    token: ServiceToken<T>,
    factory: ServiceFactory<T>,
    lifetime?: Lifetime
  ): this;
}

export interface IServiceScope extends IServiceResolver, IDisposable {
  createChildScope(configure?: (registry: IServiceRegistry) => void): IServiceScope;
}
