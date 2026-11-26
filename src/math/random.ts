import alea from "alea";
import type { Stringifiable } from "./types.ts";

/**
 * Random - Seeded pseudo-random number generator.
 *
 * Part of the Math module, this class provides reproducible randomness
 * with methods like between() and betweenFloat().
 */
export class Random {
  private _prng: () => number;
  private _seed: string;

  constructor(seed: Stringifiable | undefined = undefined) {
    if (!seed) {
      seed = Math.floor(Math.random() * 1_000_000_000).toString();
    }

    const prng = alea(seed.toString());

    this._prng = prng;
    this._seed = seed.toString();
  }

  private next(): number {
    return this._prng();
  }

  between(min: number, max: number): number {
    if (Number.isInteger(min) && Number.isInteger(max)) {
      return Math.floor(this.next() * (max - min + 1)) + min;
    } else {
      return this.next() * (max - min) + min;
    }
  }

  chance(chance: number): boolean {
    return this.next() < chance;
  }

  weighted<T>(distribution: Map<T, number>): T {
    const total = distribution.values().reduce(
      (acc, value) => value + acc,
      0.0,
    );
    if (Math.abs(total - 1.0) > 1e-9) {
      throw new Error(
        `Total of operation distribution must be 1.0, got ${total}`,
      );
    }

    const r = this.next();
    let cumulative = 0.0;
    for (const [item, weight] of distribution) {
      cumulative += weight;
      if (r < cumulative) {
        return item;
      }
    }

    const last = [...distribution.keys()].at(-1);
    if (last === undefined) {
      throw new Error("Distribution must not be empty");
    }
    return last;
  }

  pick<T>(items: T[]): T {
    const idx = this.between(0, items.length - 1);
    return items[idx];
  }

  get seed(): string {
    return this._seed;
  }
}
