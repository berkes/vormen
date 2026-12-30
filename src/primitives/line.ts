import { Line as SvgLine } from "@svgdotjs/svg.js";
import type { Point } from "./point.ts";

interface LineSvgOptions {
  color?: string;
  strokeWidth?: number;
}

/**
 * Line
 *
 * Part of the Primitives module, this class represents a line in a 2D space.
 * Provides operations for vector calculations, point arithmetic, and distance
 * calculations.
 */
export class Line {
  private _start: Point;
  private _end: Point;

  constructor(start: Point, end: Point) {
    this._start = start;
    this._end = end;
  }

  /**
   * Get the start point of the line.
   * @returns The start point of the line.
   */
  get start(): Point {
    return this._start;
  }

  /**
   * Get the end point of the line.
   * @returns The end point of the line.
   */
  get end(): Point {
    return this._end;
  }

  element(
    { color = "black", strokeWidth = 1 }: LineSvgOptions = {},
  ): SvgLine {
    return new SvgLine()
      .plot(this.start.x, this.start.y, this.end.x, this.end.y)
      .fill("none")
      .stroke({ color, width: strokeWidth });
  }

  svg(options: LineSvgOptions = {}): string {
    return this.element(options).svg();
  }

  /**
   * Get the length of the line.
   * @returns The length of the line.
   */
  get length(): number {
    return this.start.dist(this.end);
  }
}
