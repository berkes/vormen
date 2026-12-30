/**
 * RoundedPathBuilder - Building SVG paths with rounded corners.
 *
 * Extends the PathBuilder from path.ts: every point in the path becomes a
 * corner, drawn as a quadratic bezier curve with the configured radius.
 *
 * Features:
 * - Round the corners of a path with a radius
 * - Optionally constrain the radius to half the distance to the neighbouring
 *   points, so corners never overlap
 */

import { type PathArray, PathBuilder } from "./path_builder.ts";

export class RoundedPathBuilder extends PathBuilder {
  private _radius: number = 0;
  private _constrained: boolean = false;

  protected override _copy(): this {
    const copy = super._copy();
    copy._radius = this._radius;
    copy._constrained = this._constrained;
    return copy;
  }

  withRounding(radius: number): this {
    const copy = this._copy();
    copy._radius = radius;
    return copy;
  }

  /**
   * Constrain the rounding radius to half the distance to the neighbouring
   * points, so corners never overlap. The default is unconstrained; use
   * `withRoundingUnconstrained()` to go back.
   */
  withRoundingConstrained(): this {
    const copy = this._copy();
    copy._constrained = true;
    return copy;
  }

  /**
   * Do not constrain the rounding radius. This is the default; it undoes a
   * previous `withRoundingConstrained()`.
   */
  withRoundingUnconstrained(): this {
    const copy = this._copy();
    copy._constrained = false;
    return copy;
  }

  translate(translateX: number, translateY: number): this {
    const copy = this._copy();
    copy._points = copy._points.map((point) =>
      point.add({ x: translateX, y: translateY })
    );
    return copy;
  }

  protected override buildSegments(): PathArray {
    const segments: PathArray = [];
    const lastIdx = this.points.length - 1;

    this.points.forEach((point, idx) => {
      // On an open path the begin and end stay where they are, instead of
      // bending towards each other as if the path were closed.
      if (!this._closed && idx === 0) {
        segments.push(["M", point.x, point.y]);
        return;
      }
      if (!this._closed && idx === lastIdx) {
        segments.push(["L", point.x, point.y]);
        return;
      }

      const prev = this.getCyclic(idx - 1);
      const next = this.getCyclic(idx + 1);

      let radius = this._radius;
      if (this._constrained) {
        const dist1 = point.dist(prev);
        const dist2 = point.dist(next);
        radius = Math.min(radius, dist1 / 2, dist2 / 2);
      }

      const newPoint1 = point.pointAtDistanceTowards(prev, radius);
      const newPoint2 = point.pointAtDistanceTowards(next, radius);

      if (idx === 0) {
        segments.push(["M", newPoint1.x, newPoint1.y]);
      }

      segments.push(["L", newPoint1.x, newPoint1.y]);
      segments.push(["Q", point.x, point.y, newPoint2.x, newPoint2.y]);
    });
    return segments;
  }
}
