/**
 * Unit tests for Point and Vector primitives.
 */
import { Line } from "./line.ts";
import { Point } from "./point.ts";
import { Vector } from "./vector.ts";
import {
  assert,
  assertAlmostEquals,
  assertEquals,
  assertNotStrictEquals,
  assertStringIncludes,
  assertThrows,
} from "@std/assert";
import { parse } from "@std/xml";
import { registerWindow } from "@svgdotjs/svg.js";
import { createSVGWindow } from "svgdom";

Deno.test("Point.to() creates vector from this point to other", () => {
  const a = new Point(1, 2);
  const b = new Point(4, 6);
  const vec = a.to(b);
  assertEquals(vec.x, 3);
  assertEquals(vec.y, 4);
});

Deno.test("Point.add() offsets point by vector", () => {
  const p = new Point(1, 2);
  const v = new Vector(3, 4);
  const result = p.add(v);
  assertEquals(result.x, 4);
  assertEquals(result.y, 6);
});

Deno.test("Point.add() accepts any Position, not just Vector", () => {
  const p = new Point(1, 2);
  // A plain object with x/y works
  const result = p.add({ x: 3, y: 4 });
  assertEquals(result.x, 4);
  assertEquals(result.y, 6);
  // Another Point works too
  const result2 = p.add(new Point(10, 20));
  assertEquals(result2.x, 11);
  assertEquals(result2.y, 22);
});

Deno.test("Point.dist() calculates distance", () => {
  const a = new Point(1, 2);
  const b = new Point(4, 6);
  assertEquals(a.dist(b), 5);
});

Deno.test("Point.equals() checks equality", () => {
  const a = new Point(1, 2);
  const b = new Point(1, 2);
  const c = new Point(2, 3);
  assert(a.equals(b));
  assert(!a.equals(c));
});

Deno.test("Point.toString() returns a labeled log summary", () => {
  const p = new Point(3, 4);
  assertEquals(p.toString(), "Point(x: 3, y: 4)");
});

Deno.test("Point.element() and Point.svg() expose the same configurable native dot", () => {
  const window = createSVGWindow();
  registerWindow(window, window.document);
  const point = new Point(3, 4);
  const options = { color: "#123456", strokeWidth: 2.5 };
  const element = point.element(options);
  const doc = parse(element.svg());

  assertEquals(doc.root.name.local, "path");
  assertEquals(doc.root.attributes["class"], "dot");
  assertEquals(doc.root.attributes["d"], "M 3 4 L 3 4");
  assertEquals(doc.root.attributes["fill"], "none");
  assertEquals(doc.root.attributes["stroke"], "#123456");
  assertEquals(doc.root.attributes["stroke-width"], "2.5");
  assertEquals(doc.root.attributes["stroke-linecap"], "round");
  assertNotStrictEquals(point.element(), element);
  assertEquals(point.svg(options), element.svg());
});

Deno.test("Point.debug() accepts color and stroke width overrides", () => {
  const svg = new Point(3, 4).debug({ color: "#123456", strokeWidth: 2.5 });

  assertEquals(
    svg,
    '<g class="debug-point"><path d="M 3 4 L 3 4" fill="none" stroke="#123456" stroke-width="2.5" stroke-linecap="round" /></g>',
  );
});

Deno.test("Point.debug() can label the point coordinates", () => {
  const svg = new Point(3, 4).debug({ coordinates: "xy" });

  assertEquals(
    svg,
    '<g class="debug-point"><path d="M 3 4 L 3 4" fill="none" stroke="red" stroke-width="1" stroke-linecap="round" /><text class="debug-point-coordinates" x="8" y="-1" fill="red" stroke="none">Point(x: 3, y: 4)</text></g>',
  );
});

Deno.test("Point.clamp() - within range returns the point unchanged", () => {
  const p = new Point(5, 5);
  const result = p.clamp(new Point(0, 0), new Point(10, 10));
  assertEquals(result.x, 5);
  assertEquals(result.y, 5);
});

Deno.test("Point.clamp() - below range clamps to the minimum", () => {
  const p = new Point(-5, -5);
  const result = p.clamp(new Point(0, 0), new Point(10, 10));
  assertEquals(result.x, 0);
  assertEquals(result.y, 0);
});

Deno.test("Point.clamp() - above range clamps to the maximum", () => {
  const p = new Point(15, 15);
  const result = p.clamp(new Point(0, 0), new Point(10, 10));
  assertEquals(result.x, 10);
  assertEquals(result.y, 10);
});

Deno.test("Point.clamp() - clamps x and y independently", () => {
  const p = new Point(-5, 15);
  const result = p.clamp(new Point(0, 0), new Point(10, 10));
  assertEquals(result.x, 0);
  assertEquals(result.y, 10);
});

Deno.test("Point.pointAtDistanceTowards() - basic case", () => {
  const start = new Point(0, 0);
  const end = new Point(0, 10);
  const result = start.pointAtDistanceTowards(end, 5);
  assertEquals(result.x, 0);
  assertEquals(result.y, 5);
});

Deno.test("Point.pointAtDistanceTowards() - diagonal line", () => {
  const start = new Point(0, 0);
  const end = new Point(3, 4); // hypotenuse = 5
  const result = start.pointAtDistanceTowards(end, 2.5);
  // Vector from start to end is (3,4), normalized is (0.6, 0.8)
  // Scaled by 2.5: (1.5, 2.0)
  assertEquals(result.x, 1.5);
  assertEquals(result.y, 2.0);
});

Deno.test("Point.pointAtDistanceTowards() - example from docs", () => {
  // Example: point at distance L from end point b towards point a
  // This is: b.pointAtDistanceTowards(a, L)
  const a = new Point(0, 0);
  const b = new Point(10, 0);
  const L = 3;
  const result = b.pointAtDistanceTowards(a, L);
  assertEquals(result.x, 7);
  assertEquals(result.y, 0);
});

Deno.test("Point.pointAtDistanceTowards() - throws on degenerate line", () => {
  const a = new Point(5, 5);
  assertThrows(
    () => a.pointAtDistanceTowards(a, 10),
    Error,
    "Cannot calculate direction: start and end are the same point",
  );
});

Deno.test("Point.pointAtDistanceTowards() - distance of 0", () => {
  const a = new Point(0, 0);
  const b = new Point(10, 10);
  const result = a.pointAtDistanceTowards(b, 0);
  assertEquals(result.x, 0);
  assertEquals(result.y, 0);
});

Deno.test("Vector.length - simple case", () => {
  const v = new Vector(3, 4);
  assertEquals(v.length, 5);
});

Deno.test("Vector.length - zero vector", () => {
  const v = new Vector(0, 0);
  assertEquals(v.length, 0);
});

Deno.test("Vector.length - negative components", () => {
  const v = new Vector(-3, -4);
  assertEquals(v.length, 5);
});

Deno.test("Vector.angle - simple case", () => {
  const v = new Vector(1, 1);
  assertEquals(v.angle, Math.PI / 4);
});

Deno.test("Vector.angle - zero vector", () => {
  const v = new Vector(0, 0);
  assertEquals(v.angle, 0);
});

Deno.test("Vector.angle - negative components", () => {
  const v = new Vector(-1, -1);
  assertEquals(v.angle, -3 * Math.PI / 4);
});

Deno.test("Vector.normalized - simple case", () => {
  const v = new Vector(3, 4);
  const normalized = v.normalized;
  assertEquals(normalized.x, 0.6);
  assertEquals(normalized.y, 0.8);
  assertEquals(normalized.length, 1);
});

Deno.test("Vector.normalized - throws on zero vector", () => {
  const v = new Vector(0, 0);
  assertThrows(
    () => v.normalized,
    Error,
    "Cannot normalize the zero vector",
  );
});

Deno.test("Vector.scale() - positive scale", () => {
  const v = new Vector(1, 2);
  const scaled = v.scale(3);
  assertEquals(scaled.x, 3);
  assertEquals(scaled.y, 6);
});

Deno.test("Vector.scale() - negative scale", () => {
  const v = new Vector(1, 2);
  const scaled = v.scale(-2);
  assertEquals(scaled.x, -2);
  assertEquals(scaled.y, -4);
});

Deno.test("Vector.negate() - basic case", () => {
  const v = new Vector(3, 4);
  const negated = v.negate();
  assertEquals(negated.x, -3);
  assertEquals(negated.y, -4);
});

Deno.test("Vector.add() - basic case", () => {
  const v = new Vector(1, 2);
  const result = v.add(new Vector(3, 4));
  assertEquals(result.x, 4);
  assertEquals(result.y, 6);
});

Deno.test("Vector.add() - with negative components", () => {
  const v = new Vector(1, 2);
  const result = v.add(new Vector(-3, -4));
  assertEquals(result.x, -2);
  assertEquals(result.y, -2);
});

Deno.test("Vector.static lerp()", () => {
  const a = new Vector(0, 0);
  const b = new Vector(10, 10);
  const result = Vector.lerp(a, b, 0.5);
  assertEquals(result.x, 5);
  assertEquals(result.y, 5);
});

Deno.test("Vector.dist() - distance between vectors", () => {
  const a = new Vector(0, 0);
  const b = new Vector(3, 4);
  assertEquals(a.dist(b), 5);
});

Deno.test("Vector.distX() - horizontal distance", () => {
  const a = new Vector(1, 5);
  const b = new Vector(4, 5);
  assertEquals(a.distX(b), 3);
});

Deno.test("Vector.distY() - vertical distance", () => {
  const a = new Vector(5, 1);
  const b = new Vector(5, 4);
  assertEquals(a.distY(b), 3);
});

Deno.test("Vector.toString() returns a labeled log summary", () => {
  const v = new Vector(3, 4);
  assertEquals(v.toString(), "Vector(x: 3, y: 4)");
});

Deno.test("Chained operations: pointAtDistanceFromEnd example", () => {
  // This demonstrates the example from the documentation:
  // const back = a.to(b).normalized.scale(l).negate();
  // return b.add(back);
  const a = new Point(0, 0);
  const b = new Point(10, 0);
  const l = 3;

  // Manual calculation using chained operations
  const back = a.to(b).normalized.scale(l).negate();
  const result = b.add(back);

  assertEquals(result.x, 7);
  assertEquals(result.y, 0);

  // This should be equivalent to b.pointAtDistanceTowards(a, l)
  const result2 = b.pointAtDistanceTowards(a, l);
  assertEquals(result.x, result2.x);
  assertEquals(result.y, result2.y);
});

Deno.test("Vector.rotate() - rotates vector by 90 degrees (π/2 radians)", () => {
  const v = new Vector(1, 0);
  const rotated = v.rotate(Math.PI / 2);
  assertAlmostEquals(rotated.x, 0, 1e-6);
  assertAlmostEquals(rotated.y, 1, 1e-6);
});

Deno.test("Vector.rotate() - rotates vector by 180 degrees (π radians)", () => {
  const v = new Vector(1, 0);
  const rotated = v.rotate(Math.PI);
  assertAlmostEquals(rotated.x, -1, 1e-6);
  assertAlmostEquals(rotated.y, 0, 1e-6);
});

Deno.test("Vector.rotate() - rotates vector by 270 degrees (3π/2 radians)", () => {
  const v = new Vector(1, 0);
  const rotated = v.rotate(3 * Math.PI / 2);
  assertAlmostEquals(rotated.x, 0, 1e-6);
  assertAlmostEquals(rotated.y, -1, 1e-6);
});

Deno.test("Vector.rotate() - rotates vector by 0 radians (identity)", () => {
  const v = new Vector(3, 4);
  const rotated = v.rotate(0);
  assertEquals(rotated.x, 3);
  assertEquals(rotated.y, 4);
});

Deno.test("Vector.rotate() - rotates vector by 360 degrees (2π radians)", () => {
  const v = new Vector(3, 4);
  const rotated = v.rotate(2 * Math.PI);
  assertAlmostEquals(rotated.x, 3, 1e-6);
  assertAlmostEquals(rotated.y, 4, 1e-6);
});

Deno.test("Vector.rotate() - preserves length", () => {
  const v = new Vector(3, 4);
  const rotated = v.rotate(Math.PI / 4);
  assertAlmostEquals(rotated.length, v.length, 1e-6);
});

Deno.test("Vector.rotate() - zero vector rotation", () => {
  const v = new Vector(0, 0);
  const rotated = v.rotate(Math.PI / 2);
  assertEquals(rotated.x, 0);
  assertEquals(rotated.y, 0);
});

Deno.test("Vector.debug() renders the vector as an arrow with the default red stroke", () => {
  assertEquals(
    new Vector(10, 0).debug(),
    '<g class="debug-vector" stroke="red" stroke-width="1" fill="none">' +
      '<line x1="0" y1="0" x2="10" y2="0" />\n' +
      '      <path d="M 7.401923788646684,1.4999999999999998 L 10,0 L 7.401923788646684,-1.4999999999999998" />\n' +
      '      <circle cx="0" cy="0" r="3" stroke="none" fill="red" />\n' +
      "    </g>",
  );
});

Deno.test("Vector.debug() draws the line from the origin to the vector tip and the arrow head at the tip", () => {
  const svg = new Vector(3, 4).debug();
  assertStringIncludes(svg, '<line x1="0" y1="0" x2="3" y2="4" />');
  // the arrow head path passes through the tip of the vector
  assertStringIncludes(svg, "L 3,4");
  assertStringIncludes(svg, '<circle cx="0" cy="0" r="3"');
});

Deno.test("Vector.debug() accepts flat color, stroke width, and marker size options", () => {
  const svg = new Vector(3, 4).debug({
    color: "blue",
    strokeWidth: 2,
    markerSize: 5,
  });
  assertStringIncludes(svg, 'stroke="blue" stroke-width="2"');
  assertStringIncludes(svg, '<line x1="0" y1="0" x2="3" y2="4" />');
  assertStringIncludes(
    svg,
    '<circle cx="0" cy="0" r="5" stroke="none" fill="blue" />',
  );
});

Deno.test("Vector.debug() renders the zero vector", () => {
  const svg = new Vector(0, 0).debug();
  assertStringIncludes(svg, '<line x1="0" y1="0" x2="0" y2="0" />');
});

Deno.test("Line.element() and Line.svg() expose the same configurable native line", () => {
  const window = createSVGWindow();
  registerWindow(window, window.document);
  const line = new Line(new Point(1, 2), new Point(11, 12));
  const options = { color: "#123456", strokeWidth: 2.5 };
  const element = line.element(options);
  const doc = parse(element.svg());

  assertEquals(doc.root.name.local, "line");
  assertEquals(doc.root.attributes["x1"], "1");
  assertEquals(doc.root.attributes["y1"], "2");
  assertEquals(doc.root.attributes["x2"], "11");
  assertEquals(doc.root.attributes["y2"], "12");
  assertEquals(doc.root.attributes["fill"], "none");
  assertEquals(doc.root.attributes["stroke"], "#123456");
  assertEquals(doc.root.attributes["stroke-width"], "2.5");
  assertNotStrictEquals(line.element(), element);
  assertEquals(line.svg(options), element.svg());
});

Deno.test("Line.length - calculates length of line", () => {
  const line = new Line(new Point(0, 0), new Point(3, 4));
  assertEquals(line.length, 5);
});

Deno.test("Line.length() - calculates length of line with negative coordinates", () => {
  const line = new Line(new Point(-1, -1), new Point(2, 3));
  assertEquals(line.length, 5);
});

Deno.test("Line.length() - calculates length of line with same start and end points", () => {
  const line = new Line(new Point(1, 1), new Point(1, 1));
  assertEquals(line.length, 0);
});
