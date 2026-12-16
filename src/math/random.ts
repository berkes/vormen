import alea from "alea";
import type { Stringifiable } from "./types.ts";
import { Point } from "@berkes/vormen";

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

  /**
   * Returns a random item from the distribution, weighted by its probability.
   *
   * Each weight is the probability that its item is returned, so the weights
   * must sum to 1.0. The order of the items does not affect their chances.
   *
   * @param distribution - A map of items to their probability
   * @returns A randomly selected item
   * @throws Error if the weights do not sum to 1.0
   *
   * @example
   * const rnd = new Random("seed");
   * const item = rnd.weighted(new Map([["a", 0.2], ["b", 0.8]]));
   */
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

  /**
   * Returns a shuffled version of an array of items
   *
   * Uses Fisher-Yates shuffle algorithm.
   *
   * @param items - The items to shuffle
   * @returns A shuffled version of the items
   */
  shuffle<T>(items: T[]): T[] {
    const shuffled = [...items];
    for (let i = shuffled.length - 1; i > 0; i--) {
      // Micro optimization, since we know we have ints
      // we don't use .between, which checks for ints on each iteration.
      const j = Math.floor(this.next() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  get seed(): string {
    return this._seed;
  }

  /**
   * Returns a random point inside the given bounding box.
   *
   * @param x Left edge of the bounding box
   * @param y Top edge of the bounding box
   * @param width Width of the bounding box
   * @param height Height of the bounding box
   */
  point(x: number, y: number, width: number, height: number): Point {
    return new Point(
      this.between(x, x + width),
      this.between(y, y + height),
    );
  }
}
