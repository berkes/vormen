/**
 * HobbyPathBuilder - Building SVG path data strings with Hobby curves.
 *
 * Extends the PathBuilder from path_builder.ts: the points become the knots
 * of a smooth curve computed with John Hobby's algorithm (via the hobby-curve
 * package). The resulting cubic bezier segments are flattened into straight
 * line segments, so the built path consists of only M, L and Z commands.
 *
 * Features:
 * - Smooth Hobby curve through the points, flattened to L segments
 * - Configure the maximum length of each line segment with
 *   withSegmentLength() (defaults to 1)
 *
 * The points getter keeps returning the original points, not the flattened
 * segment points.
 */

import { createHobbyBezier } from "hobby-curve";
import { type PathArray, PathBuilder } from "./path_builder.ts";

type BezierPoint = { x: number; y: number };

/**
 * Evaluate a cubic bezier at t in [0, 1].
 */
function bezierAt(
  p0: BezierPoint,
  c1: BezierPoint,
  c2: BezierPoint,
  p1: BezierPoint,
  t: number,
): BezierPoint {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return {
    x: a * p0.x + b * c1.x + c * c2.x + d * p1.x,
    y: a * p0.y + b * c1.y + c * c2.y + d * p1.y,
  };
}

function dist(a: BezierPoint, b: BezierPoint): number {
  return Math.sqrt((b.x - a.x) ** 2 + (b.y - a.y) ** 2);
}

/**
 * Flatten one cubic bezier segment into points on the curve, excluding the
 * start point and including the end point. The number of steps is chosen so
 * that no chord between consecutive points exceeds segmentLength.
 */
function flattenBezier(
  p0: BezierPoint,
  c1: BezierPoint,
  c2: BezierPoint,
  p1: BezierPoint,
  segmentLength: number,
): BezierPoint[] {
  const polylineLength = dist(p0, c1) + dist(c1, c2) + dist(c2, p1);
  const steps = Math.max(1, Math.ceil(polylineLength / segmentLength));
  const points: BezierPoint[] = [];
  for (let i = 1; i <= steps; i++) {
    points.push(bezierAt(p0, c1, c2, p1, i / steps));
  }
  return points;
}

export class HobbyPathBuilder extends PathBuilder {
  private _segmentLength: number = 1;

  protected override _copy(): this {
    const copy = super._copy();
    copy._segmentLength = this._segmentLength;
    return copy;
  }

  withSegmentLength(segmentLength: number): this {
    const copy = this._copy();
    copy._segmentLength = segmentLength;
    return copy;
  }

  protected override buildSegments(): PathArray {
    const segments: PathArray = [["M", this.start.x, this.start.y]];
    const beziers = createHobbyBezier(this.points, {
      cyclic: this.closed,
    });
    let current: BezierPoint = this.start;
    for (const { startControl, endControl, point } of beziers) {
      for (
        const flattened of flattenBezier(
          current,
          startControl,
          endControl,
          point,
          this._segmentLength,
        )
      ) {
        segments.push(["L", flattened.x, flattened.y]);
      }
      current = point;
    }
    return segments;
  }
}
