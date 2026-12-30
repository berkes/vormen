---
sidebar_position: 5
title: "Primitives: Point and Vector"
---

import useBaseUrl from "@docusaurus/useBaseUrl";

`Point` and `Vector` compute a line between two points, a point 80 units from b towards a (`pointAtDistanceTowards`), and a point via vector math (`a.to(b).normalized.scale(-40)`). `Point.element()` also renders the calculated points as plottable dots.

**Download:** <a href={useBaseUrl("/downloads/cookbook-primitives.ts")} download>cookbook-primitives.ts</a> — run it
as described under [Download and run an example](/examples).

```vorm name="cookbook-primitives"
/**
 * Cookbook: Primitives — Point and Vector.
 *
 * Here: a line between two points, a point at a distance from b towards a,
 * and a point derived by scaling the vector a->b. The calculated points are
 * drawn as dots with Point.element().
 */
import { Drawing, Point, Vormen } from "@berkes/vormen";

function draw(): string {
  const drawing = new Drawing()
    .withSize(320, 240)
    .withBackground("#ffffff");
  const canvas = drawing.build();

  const a = new Point(40, 200);
  const b = new Point(280, 40);

  canvas.line(a.x, a.y, b.x, b.y).stroke({ color: "#333", width: 2 });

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
