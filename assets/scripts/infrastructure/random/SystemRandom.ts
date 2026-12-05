import { IRandom } from '../../domain/ports/IRandom';

export class SystemRandom implements IRandom {
  public nextInt(minInclusive: number, maxExclusive: number): number {
    if (maxExclusive <= minInclusive) {
      throw new Error(
        `Invalid nextInt range: [${minInclusive}, ${maxExclusive})`
      );
    }
    return minInclusive + Math.floor(Math.random() * (maxExclusive - minInclusive));
  }
}
