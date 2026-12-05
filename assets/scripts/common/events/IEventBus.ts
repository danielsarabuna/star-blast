export type Unsubscribe = () => void;

export interface IEventPublisher<TEventMap> {
  publish<K extends keyof TEventMap>(event: K, payload: TEventMap[K]): void;
}

export interface IEventSubscriber<TEventMap> {
  subscribe<K extends keyof TEventMap>(
    event: K,
    handler: (payload: TEventMap[K]) => void
  ): Unsubscribe;
}

export interface IEventBus<TEventMap>
  extends IEventPublisher<TEventMap>,
    IEventSubscriber<TEventMap> {}
