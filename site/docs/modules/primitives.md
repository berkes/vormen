---
sidebar_position: 7
title: Primitives
---

Geometric primitives for vector mathematics. Contains Point, Line, and Vector.
Vector is calculation-only; Point and Line also support SVG output.

- **Point**: Represents a point in 2D space with x and y coordinates. Provides
  methods for vector calculations like `to()` (creates a vector between points),
  `add()` (offsets a point by a vector), `equals()` (compares points), and
  `pointAtDistanceTowards()` (finds a point at a specific distance towards
  another point).
- **Line**: Represents a line between two Points and provides its length.
  `element()` returns a fresh native svg.js `<line>` with configurable color and
  stroke width; `svg()` serializes it to a string. Add it with
  `canvas.add(line.element())`.
- **Vector**: Represents a 2D vector with x and y components. Provides
  operations like `length` (Euclidean magnitude), `normalized` (unit vector),
  `scale()` (scaling), `negate()` (reversal), and `dist()` (distance between
  vectors), as well as linear interpolation via `Vector.lerp()`. `debug()`
  returns a debug-only arrow string and accepts flat `color`, `strokeWidth`, and
  `markerSize` options, defaulting to red, 1, and 3.

The example calculation for finding a point at distance L from point b towards
point a can be expressed as either:

```javascript
// Using the convenience method
const result = b.pointAtDistanceTowards(a, L);

// Or using chained vector operations
const back = a.to(b).normalized.scale(L).negate();
const result = b.add(back);
```

## Point output

`Point.element()` returns a fresh svg.js zero-length `<path class="dot">` with a
round stroke cap; `Point.svg()` serializes it to a string. Add the element to a
drawing with `canvas.add(point.element())`. SVG-to-G-code converters can select
`.dot` and emit pen down followed by pen up without XY travel; the stroke width
controls only the visible dot diameter.

```ts
canvas.add(new Point(10, 20).element({ color: "#c0392b", strokeWidth: 2 }));
```

`Point.debug()` returns a separate debug-only group, red by default. Use
`coordinates: "xy"` to add a coordinate label; debug groups never use the
plottable `.dot` class.

```ts
canvas.svg(new Point(10, 20).debug({ coordinates: "xy" }));
```

## Example

Dedicated example: [Primitives cookbook page](/cookbook/primitives)
(download + source there). Rendered output:

```vorm name="modules-primitives-demo"
import { Drawing, Line, Point, Vormen } from "@berkes/vormen";

function draw(): string {
  const drawing = new Drawing().withSize(120, 120).withBackground("#fff");
  const canvas = drawing.build();
  const a = new Point(20, 100);
  const b = new Point(100, 20);
  canvas.add(new Line(a, b).element({ color: "#333", strokeWidth: 2 }));
  const c = b.pointAtDistanceTowards(a, 30);
  canvas.add(c.element({ color: "#c0392b", strokeWidth: 12 }));
  return drawing.svg();
}

Vormen(draw, {});
```
