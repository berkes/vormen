import { Path } from "@svgdotjs/svg.js";
import type { Position } from "../interfaces/position.ts";
import { Vector } from "./vector.ts";

interface PointSvgOptions {
  color?: string;
  strokeWidth?: number;
}

/**
 * Point - Geometric primitive for a point in 2D space.
 *
 * Part of the Primitives module, this class represents a point in a 2D space.
 * Provides operations for vector calculations, point arithmetic, and distance-based
 * point positioning.
 */
export class Point {
  private _x: number;
  private _y: number;

  constructor(x: number, y: number) {
    this._x = x;
    this._y = y;
  }

  get x(): number {
    return this._x;
  }

  set x(x: number) {
    this._x = x;
  }

  get y(): number {
    return this._y;
  }

  set y(y: number) {
    this._y = y;
  }

  /**
   * Creates a Point at the origin (0, 0).
   */
  static origin(): Point {
    return new Point(0, 0);
  }

  /**
   * Creates a vector from this point to another point.
   *
   * @example
   * const a = new Point(0, 0);
   * const b = new Point(3, 4);
   * const vector = a.to(b); // Vector(3, 4)
   */
  to(other: Point): Vector {
    return new Vector(other.x - this.x, other.y - this.y);
  }

  /**
   * Returns a new point offset by the given vector.
   * This is equivalent to: new Point(this.x + v.x, this.y + v.y)
   *
   * @example
   * const p = new Point(1, 2);
   * const v = new Vector(3, 4);
   * const result = p.add(v); // Point(4, 6)
   */
  add<T extends Position>(v: T): Point {
    return new Point(this.x + v.x, this.y + v.y);
  }

  /**
   * Returns a new point at the specified distance from this point towards another point.
   *
   * This calculates the unit vector from this point to the other point, scales it by
   * the given distance, and adds it to this point. The result is a point on the line
   * between this point and the other point, at exactly `distance` units away from this point.
   *
   * @param other - The target point defining the direction
   * @param distance - The distance from this point towards the other point
   * @returns A new Point at the specified distance towards the other point
   * @throws Error if this point and the other point are the same (degenerate line)
   *
   * @example
   * // Point at distance 5 from (0,0) towards (0,10)
   * const start = new Point(0, 0);
   * const end = new Point(0, 10);
   * const pointAt5 = start.pointAtDistanceTowards(end, 5); // Point(0, 5)
   *
   * @example
   * // To find a point at distance L from end point b towards point a:
   * // b.pointAtDistanceTowards(a, L)
   * // This is equivalent to: b.add(b.to(a).normalized.scale(L))
   * const a = new Point(0, 0);
   * const b = new Point(10, 0);
   * const pointAt3FromB = b.pointAtDistanceTowards(a, 3); // Point(7, 0)
   */
  pointAtDistanceTowards(other: Point, distance: number): Point {
    if (this.equals(other)) {
      throw new Error(
        "Cannot calculate direction: start and end are the same point",
      );
    }
    return this.add(this.to(other).normalized.scale(distance));
  }

  /**
   * Calculates the Euclidean distance between this point and another point.
   */
  dist(other: Point): number {
    return Math.sqrt((other.x - this.x) ** 2 + (other.y - this.y) ** 2);
  }

  /**
   * Checks if this point is equal to another point.
   * Uses strict equality (===) for both x and y coordinates.
   */
  equals(other: Point): boolean {
    return this.x === other.x && this.y === other.y;
  }

  /**
   * Clamps this point between a minimum and maximum point.
   *
   * Returns a new point with the x and y coordinates clamped to the range
   * [min.x, max.x] and [min.y, max.y], respectively.
   *
   * @param min - The minimum point
   * @param max - The maximum point
   * @returns A new Point clamped to the given range
   */
  clamp(min: Point, max: Point): Point {
    return new Point(
      Math.min(Math.max(this.x, min.x), max.x),
      Math.min(Math.max(this.y, min.y), max.y),
    );
  }

  element(
    { color = "black", strokeWidth = 1 }: PointSvgOptions = {},
  ): Path {
    return new Path()
      .plot(`M ${this.x} ${this.y} L ${this.x} ${this.y}`)
      .addClass("dot")
      .fill("none")
      .stroke({ color, width: strokeWidth, linecap: "round" });
  }

  svg(options: PointSvgOptions = {}): string {
    return this.element(options).svg();
  }

  debug(
    { color = "red", strokeWidth = 1, coordinates }: {
      color?: string;
      strokeWidth?: number;
      coordinates?: "xy";
    } = {},
  ): string {
    const label = coordinates === "xy"
      ? `<text class="debug-point-coordinates" x="${this.x + 5}" y="${
        this.y - 5
      }" fill="${color}" stroke="none">${this.toString()}</text>`
      : "";
    return `<g class="debug-point"><path d="M ${this.x} ${this.y} L ${this.x} ${this.y}" ` +
      `fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" />${label}</g>`;
  }

  /**
   * Returns a labeled log summary of this point.
   */
  toString(): string {
    return `Point(x: ${this.x}, y: ${this.y})`;
  }
}
