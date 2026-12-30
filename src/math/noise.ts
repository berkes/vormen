import { createNoise2D, type NoiseFunction2D } from "simplex-noise";
import alea from "alea";
import type { Stringifiable } from "./types.ts";

/**
 * Noise - Seeded Simplex noise generator.
 *
 * Part of the Math module, this class provides reproducible noise generation
 * for use in generative art. Use the get(x, y) method to sample noise values.
 */
class Noise {
  private _noise: NoiseFunction2D;
  private _offsetX: number = 0;
  private _offsetY: number = 0;

  constructor(seed: Stringifiable = "seed") {
    const prng = alea(seed);

    this._noise = createNoise2D(prng);
  }

  /**
   * Get noise value at a given coordinate.
   *
   * @param x - The x coordinate.
   * @param y - The y coordinate.
   * @param axisScale - The scale of the axis. Defaults to 1.0.
   */
  get(x: number, y: number, axisScale: number = 1.0): number {
    const noiseX = (x * axisScale) + this._offsetX;
    const noiseY = (y * axisScale) + this._offsetY;
    return this._noise(noiseX, noiseY);
  }

  move(offsetX: number, offsetY: number) {
    this._offsetX += offsetX;
    this._offsetY += offsetY;
  }
}

export { Noise };
