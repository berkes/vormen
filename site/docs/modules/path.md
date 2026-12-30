---
sidebar_position: 8
title: Path
---

Building SVG paths from points, as defined in the
[w3c SVG Spec on PathData](https://www.w3.org/TR/SVG/paths.html#PathData).
Contains the Path, PathBuilder, RoundedPathBuilder and HobbyPathBuilder classes.

- **Path**: The thing returned by `build()`. `points` exposes the source points
  and `closed` is derived from the segments. `array()` exposes those segments
  for path-intersection, `pathData()` returns SVG path data, and `toString()`
  returns a `Path(points: N, closed: boolean)` log summary. `element()` returns
  a fresh svg.js path for manipulation and insertion, and `svg()` serializes
  that element to a string.
- **PathBuilder**: Builds an angular path (straight line segments) from a list
  of points. Uses the builder pattern: `new PathBuilder(points)`, optionally
  `.withClosed()` to close the path, then `.build()` returns a Path.
- **RoundedPathBuilder**: Extends PathBuilder to draw every corner as a
  quadratic bezier curve. Set the corner radius with `.withRounding(radius)` and
  optionally `.withRoundingConstrained()` to shrink the radius so corners
  never overlap on close-together points.
- **HobbyPathBuilder**: Extends PathBuilder to draw a smooth curve through the
  points using John Hobby's algorithm (via the
  [hobby-curve](https://www.npmjs.com/package/hobby-curve) package). The cubic
  bezier segments are emitted as `C` commands, so the built path consists of
  only `M`, `C` and `Z` commands. The `points` getter still returns the
  original points, not the bezier control points.

All builders are constructed from points, so a path built with one can be
re-drawn with the other by re-using the builder's points, e.g.
`new RoundedPathBuilder(linearBuilder.points)`.

All builder methods (`withClosed()`, `push()`, `withRounding()` and
`withRoundingConstrained()`) return a new builder and leave the builder they
were called on unchanged.

## Example

Dedicated example: [Path cookbook page](/cookbook/path)
(download + source there). Rendered output:

```vorm name="modules-path-demo"
import { Drawing, Path, PathBuilder, Point, RoundedPathBuilder, Vormen } from "@berkes/vormen";

function draw(): string {
  const drawing = new Drawing().withSize(240, 120).withBackground("#fff");
  const canvas = drawing.build();
  const pts = [new Point(15, 90), new Point(45, 30), new Point(75, 80), new Point(105, 25)];
  const linear: Path = new PathBuilder(pts).withClosed().build();
  canvas.add(linear.element().fill("none").stroke({ color: "#333", width: 2 }));
  const shifted = pts.map((p) => new Point(p.x + 120, p.y));
  canvas.add(new RoundedPathBuilder(shifted).withRounding(10).withClosed().build().element()
    .fill("rgba(91,75,138,0.15)").stroke({ color: "#5b4b8a", width: 2 }));
  return drawing.svg();
}

Vormen(draw, {});
```
