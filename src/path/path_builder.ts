/**
 * Path - Building SVG paths from points.
 *
 * This module provides the Path thing and the PathBuilder class, using path
 * data as defined in
 * [https://www.w3.org/TR/SVG/paths.html#PathData](w3c SVG Spec on PathData).
 *
 * Features:
 * - Build a Path from points
 * - Access segments as a PathArray (usable with svg.js and path-intersection)
 * - Render a Path as a native svg.js element or an SVG string
 * - Utilities to get first, last, previous etc points
 */
import { Path as SvgPath, type PathCommand } from "@svgdotjs/svg.js";
import type { Point } from "../primitives/point.ts";
import { hilbertSort } from "../math/hilbert_sort.ts";

/**
 * PathSegment - a single segment of an SVG path: a command letter followed by
 * its numeric arguments, e.g. `["M", 10, 20]` or `["Q", 1, 2, 3, 4]`.
 *
 * This is svg.js's `PathCommand`. Every PathSegment is therefore also a
 * path-intersection `PathComponent` (`[string, ...number[]]`), so a PathArray
 * can be passed to both libraries without casts.
 */
export type PathSegment = PathCommand;

/**
 * PathArray - an SVG path in multi-dimensional array form: a list of
 * PathSegments, e.g. `[["M", 0, 0], ["L", 10, 10], ["Z"]]`.
 *
 * Compatible with svg.js's `PathArrayAlias` and with path-intersection's
 * `Path` / `PathComponent[]`.
 */
export type PathArray = PathSegment[];

/**
 * Render one segment as SVG path data: the command letter followed by its
 * arguments, coordinate pairs joined with a comma, e.g. `Q0 0,2 0`.
 */
function renderSegment([command, ...args]: PathSegment): string {
  const pairs: string[] = [];
  for (let i = 0; i < args.length; i += 2) {
    pairs.push(
      i + 1 < args.length ? `${args[i]} ${args[i + 1]}` : `${args[i]}`,
    );
  }
  return `${command}${pairs.join(",")}`;
}

export class Path {
  private _points: Point[];
  private _segments: PathArray;

  constructor(points: Point[], segments: PathArray) {
    this._points = points;
    this._segments = segments;
  }

  get points(): Point[] {
    return this._points;
  }

  get closed(): boolean {
    return this.array().at(-1)?.[0] === "Z";
  }

  array(): PathArray {
    return this._segments;
  }

  pathData(): string {
    return this._segments.map(renderSegment).join("");
  }

  toString(): string {
    return `Path(points: ${this.points.length}, closed: ${this.closed})`;
  }

  element(): SvgPath {
    return new SvgPath().plot(this.pathData());
  }

  svg(): string {
    return this.element().svg();
  }
}

export class PathBuilder {
  protected _points: Point[];
  protected _closed: boolean = false;

  constructor(points: Point[]) {
    this._points = points;
  }

  /**
   * Copy this builder's configuration onto a new builder of the same class.
   * Subclasses must override this to copy their own configuration.
   */
  protected _copy(): this {
    const copy = Object.create(Object.getPrototypeOf(this)) as this;
    copy._points = [...this._points];
    copy._closed = this._closed;
    return copy;
  }

  /**
   * Close the path with a `Z` segment on build(). The default is an open
   * path; use `withOpen()` to go back to open after `withClosed()`.
   */
  withClosed(): this {
    const copy = this._copy();
    copy._closed = true;
    return copy;
  }

  /**
   * Keep the path open (no `Z` segment). This is the default; it undoes a
   * previous `withClosed()`.
   */
  withOpen(): this {
    const copy = this._copy();
    copy._closed = false;
    return copy;
  }

  push(point: Point): this {
    const copy = this._copy();
    copy._points.push(point);
    return copy;
  }

  /**
   * Returns a copy of this builder with its points sorted along a Hilbert
   * space-filling curve (CGAL's `hilbert_sort`), so that points that are
   * close together in the plane also end up next to each other in the path.
   */
  withSorted(): this {
    const copy = this._copy();
    copy._points = hilbertSort(this._points);
    return copy;
  }

  get(idx: number): Point {
    if (idx < 0 || idx >= this._points.length) {
      throw new Error(
        `Index ${idx} out of bounds: 0..${this._points.length - 1}`,
      );
    }
    return this._points[idx];
  }

  tryGet(idx: number): Point | undefined {
    return this._points[idx];
  }

  getCyclic(idx: number): Point {
    if (this._points.length <= 0) {
      throw new Error("No points in path");
    }
    if (idx < 0) {
      return this.getCyclic(this._points.length + idx);
    } else if (idx >= this._points.length) {
      return this.getCyclic(idx - this._points.length);
    } else {
      return this.get(idx);
    }
  }

  indexOf(point: Point): number {
    return this._points.indexOf(point);
  }

  get points(): Point[] {
    return this._points;
  }

  /**
   * Whether the built path is closed with a `Z` segment. Subclasses use this
   * in buildSegments() to render closed paths consistently.
   */
  protected get closed(): boolean {
    return this._closed;
  }

  get start(): Point {
    return this._points[0]!;
  }

  get end(): Point {
    return this._points[this._points.length - 1]!;
  }

  /**
   * Build the path from its segments.
   */
  build(): Path {
    return new Path(this.points, this.array());
  }

  /**
   * The path as a PathArray: all segments, including the closing `["Z"]` when
   * the path is closed. Suitable for svg.js (`plot(d)`) and path-intersection.
   */
  array(): PathArray {
    const segments = this.buildSegments();
    if (this._closed) {
      segments.push(["Z"]);
    }
    return segments;
  }

  /**
   * Build the segments of the (open) path. Subclasses override this to change
   * the shape of the path; `array()` and `build()` derive from it.
   */
  protected buildSegments(): PathArray {
    const segments: PathArray = [["M", this.start.x, this.start.y]];
    this._points.forEach((point) => {
      segments.push(["L", point.x, point.y]);
    });
    return segments;
  }
}
