export enum BoosterType {
  Teleport = 'teleport',
  Bomb = 'bomb',
}

export type BoosterSnapshot = Readonly<Record<BoosterType, number>>;
