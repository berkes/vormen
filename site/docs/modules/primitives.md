---
sidebar_position: 7
title: Primitives
---

Geometric primitives for vector mathematics. Contains Point and Vector. Vector
is calculation-only; Point also supports SVG output.

- **Point**: Represents a point in 2D space with x and y coordinates. Provides
  methods for vector calculations like `to()` (creates a vector between points),
  `add()` (offsets a point by a vector), `equals()` (compares points), and
  `pointAtDistanceTowards()` (finds a point at a specific distance towards
  another point). `element()` returns a fresh svg.js `<path class="dot">` for
  display and plotting; add it with `canvas.add(point.element())`. `svg()`
  serializes that element to a string. `debug()` returns a separate debug-only
  group, red by default; pass `coordinates: "xy"` to include a coordinate label.
- **Vector**: Represents a 2D vector with x and y components. Provides
  operations like `length` (Euclidean magnitude), `normalized` (unit vector),
  `scale()` (scaling), `negate()` (reversal), and `dist()` (distance between
  vectors), as well as linear interpolation via `Vector.lerp()`.

The example calculation for finding a point at distance L from point b towards
point a can be expressed as either:

```javascript
// Using the convenience method
const result = b.pointAtDistanceTowards(a, L);

// Or using chained vector operations
const back = a.to(b).normalized.scale(L).negate();
const result = b.add(back);
```

## Example

Dedicated example: [Primitives cookbook page](/cookbook/primitives)
(download + source there). Rendered output:

```vorm name="modules-primitives-demo"
import { Drawing, Point, Vormen } from "@berkes/vormen";

function draw(): string {
  const drawing = new Drawing().withSize(120, 120).withBackground("#fff");
  const canvas = drawing.build();
  const a = new Point(20, 100);
  const b = new Point(100, 20);
  canvas.line(a.x, a.y, b.x, b.y).stroke({ color: "#333", width: 2 });
  const c = b.pointAtDistanceTowards(a, 30);
  canvas.add(c.element({ color: "#c0392b", strokeWidth: 12 }));
  return drawing.svg();
}

Vormen(draw, {});
```
