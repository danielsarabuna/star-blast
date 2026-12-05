export interface ServiceToken<T> {
  readonly id: symbol;
  readonly name: string;
  readonly __type?: T;
}

export function createToken<T>(name: string): ServiceToken<T> {
  return { id: Symbol(name), name };
}
