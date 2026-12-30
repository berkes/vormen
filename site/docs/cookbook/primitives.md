---
sidebar_position: 5
title: "Primitives: Point, Line, and Vector"
---

import useBaseUrl from "@docusaurus/useBaseUrl";

`Point`, `Line`, and `Vector` compute a line between two points, a point 80 units from b towards a (`pointAtDistanceTowards`), and a point via vector math (`a.to(b).normalized.scale(-40)`). `Line.element()` renders the line natively, while `Point.element()` renders the calculated points as plottable dots.

**Download:** <a href={useBaseUrl("/downloads/cookbook-primitives.ts")} download>cookbook-primitives.ts</a> — run it
as described under [Download and run an example](/examples).

```vorm name="cookbook-primitives"
/**
 * Cookbook: Primitives — Point, Line, and Vector.
 *
 * Here: a line between two points, a point at a distance from b towards a,
 * and a point derived by scaling the vector a->b. The calculated points are
 * drawn as dots with Point.element().
 */
import { Drawing, Line, Point, Vormen } from "@berkes/vormen";

function draw(): string {
  const drawing = new Drawing()
    .withSize(320, 240)
    .withBackground("#ffffff");
  const canvas = drawing.build();

  const a = new Point(40, 200);
  const b = new Point(280, 40);

  canvas.add(new Line(a, b).element({ color: "#333", strokeWidth: 2 }));

  // A point 80 units from b towards a.
  const c = b.pointAtDistanceTowards(a, 80);
  canvas.add(c.element({ color: "#c0392b", strokeWidth: 16 }));

  // Same idea with vector math: start at b, walk 40 units along a->b.
  const d = b.add(a.to(b).normalized.scale(-40));
  canvas.add(d.element({ color: "#2980b9", strokeWidth: 10 }));

  return drawing.svg();
}

Vormen(draw, {});
```
