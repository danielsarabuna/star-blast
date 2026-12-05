import { BoosterSnapshot, BoosterType } from '../../common/types/BoosterTypes';

export class BoosterInventory {
  private readonly counts: Record<BoosterType, number>;

  constructor(initial: BoosterSnapshot) {
    this.counts = {
      [BoosterType.Teleport]: Math.max(0, initial[BoosterType.Teleport]),
      [BoosterType.Bomb]: Math.max(0, initial[BoosterType.Bomb]),
    };
  }

  public has(type: BoosterType): boolean {
    return this.counts[type] > 0;
  }

  public consume(type: BoosterType): boolean {
    if (this.counts[type] <= 0) {
      return false;
    }
    this.counts[type] -= 1;
    return true;
  }

  public toSnapshot(): BoosterSnapshot {
    return {
      [BoosterType.Teleport]: this.counts[BoosterType.Teleport],
      [BoosterType.Bomb]: this.counts[BoosterType.Bomb],
    };
  }
}
