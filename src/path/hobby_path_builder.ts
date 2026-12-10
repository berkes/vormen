/**
 * HobbyPathBuilder - Building SVG path data strings with Hobby curves.
 *
 * Extends the PathBuilder from path_builder.ts: the points become the knots
 * of a smooth curve computed with John Hobby's algorithm (via the hobby-curve
 * package). The cubic bezier segments returned by the algorithm are emitted
 * as C commands, so the built path consists of only M, C and Z commands.
 *
 * The points getter keeps returning the original points, not the bezier
 * control points.
 */

import { createHobbyBezier } from "hobby-curve";
import { type PathArray, PathBuilder } from "./path_builder.ts";

export class HobbyPathBuilder extends PathBuilder {
  protected override buildSegments(): PathArray {
    const segments: PathArray = [["M", this.start.x, this.start.y]];
    const beziers = createHobbyBezier(this.points, {
      cyclic: this.closed,
    });
    for (const { startControl, endControl, point } of beziers) {
      segments.push([
        "C",
        startControl.x,
        startControl.y,
        endControl.x,
        endControl.y,
        point.x,
        point.y,
      ]);
    }
    return segments;
  }
}
