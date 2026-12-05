import { IRandom } from '../../assets/scripts/domain/ports/IRandom';

export class Mulberry32Random implements IRandom {
  private state: number;

  constructor(seed: number) {
    this.state = seed >>> 0;
  }

  public nextInt(minInclusive: number, maxExclusive: number): number {
    if (maxExclusive <= minInclusive) {
      throw new Error(
        `Invalid nextInt range: [${minInclusive}, ${maxExclusive})`
      );
    }
    return minInclusive + Math.floor(this.nextFloat() * (maxExclusive - minInclusive));
  }

  private nextFloat(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
}
