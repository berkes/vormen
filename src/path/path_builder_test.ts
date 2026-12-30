/**
 * Unit tests for PathBuilder.
 */
import {
  type PathArray,
  PathBuilder,
  type PathSegment,
} from "./path_builder.ts";
import { Point } from "../primitives/point.ts";
import { assertEquals, assertNotStrictEquals, assertThrows } from "@std/assert";
import { assertType } from "@std/testing/types";
import type { PathArrayAlias, PathCommand } from "@svgdotjs/svg.js";
import type { Path, PathComponent } from "path-intersection";

// Helper to create points for readability
const p = (x: number, y: number) => new Point(x, y);

// Exposes the protected buildSegments() seam for testing.
class ExposedPathBuilder extends PathBuilder {
  segments(): PathArray {
    return this.buildSegments();
  }
}

Deno.test("PathBuilder constructor with points", () => {
  const points = [p(0, 0), p(10, 0), p(10, 10), p(0, 10)];
  const builder = new PathBuilder(points);

  assertEquals(builder.points, points);
  assertEquals(builder.start, p(0, 0));
  assertEquals(builder.end, p(0, 10));
});

Deno.test("PathBuilder constructor with empty array", () => {
  const builder = new PathBuilder([]);

  assertEquals(builder.points, []);
  assertEquals(builder.start, undefined);
  assertEquals(builder.end, undefined);
});

Deno.test("PathBuilder constructor with single point", () => {
  const builder = new PathBuilder([p(5, 5)]);

  assertEquals(builder.points, [p(5, 5)]);
  assertEquals(builder.start, p(5, 5));
  assertEquals(builder.end, p(5, 5));
});

Deno.test("withClosed returns a distinct builder and leaves the original unchanged", () => {
  const builder = new PathBuilder([p(0, 0), p(10, 10)]);
  const result = builder.withClosed();

  assertNotStrictEquals(result, builder);
  assertEquals(builder.build().toString(), "M0 0L0 0L10 10");
  assertEquals(result.build().toString(), "M0 0L0 0L10 10Z");
});

Deno.test("withOpen undoes a previous withClosed", () => {
  const builder = new PathBuilder([p(0, 0), p(10, 10)]).withClosed();
  const result = builder.withOpen();

  assertNotStrictEquals(result, builder);
  assertEquals(builder.build().toString(), "M0 0L0 0L10 10Z");
  assertEquals(result.build().toString(), "M0 0L0 0L10 10");
});

Deno.test("withSorted returns a distinct builder with points in Hilbert curve order and leaves the original unchanged", () => {
  // Scrambled subset of the 4x4 lattice; the canonical Hilbert order of
  // these points is (0,0), (1,0), (1,1), (0,1), (3,0)
  const builder = new PathBuilder([
    p(3, 0),
    p(0, 1),
    p(1, 0),
    p(0, 0),
    p(1, 1),
  ]);
  const result = builder.withSorted();

  assertNotStrictEquals(result, builder);
  assertEquals(result.points, [p(0, 0), p(1, 0), p(1, 1), p(0, 1), p(3, 0)]);
  assertEquals(result.build().toString(), "M0 0L0 0L1 0L1 1L0 1L3 0");
  assertEquals(builder.points, [p(3, 0), p(0, 1), p(1, 0), p(0, 0), p(1, 1)]);
  assertEquals(builder.build().toString(), "M3 0L3 0L0 1L1 0L0 0L1 1");
});

Deno.test("withSorted chains with other builder methods", () => {
  // On the 2x2 lattice the Hilbert order is (0,0), (0,1), (1,1), (1,0)
  const builder = new PathBuilder([p(0, 0), p(1, 0), p(1, 1)])
    .withSorted()
    .withClosed();

  assertEquals(builder.points, [p(0, 0), p(1, 1), p(1, 0)]);
  assertEquals(builder.build().toString(), "M0 0L0 0L1 1L1 0Z");
});

Deno.test("push returns a distinct builder and leaves the original unchanged", () => {
  const builder = new PathBuilder([p(0, 0), p(10, 10)]);
  const result = builder.push(p(20, 20));

  assertNotStrictEquals(result, builder);
  assertEquals(builder.points, [p(0, 0), p(10, 10)]);
  assertEquals(builder.end, p(10, 10));
  assertEquals(result.points, [p(0, 0), p(10, 10), p(20, 20)]);
  assertEquals(result.end, p(20, 20));
});

Deno.test("get returns point at valid index", () => {
  const builder = new PathBuilder([p(0, 0), p(10, 10), p(20, 20)]);

  assertEquals(builder.get(0), p(0, 0));
  assertEquals(builder.get(1), p(10, 10));
  assertEquals(builder.get(2), p(20, 20));
});

Deno.test("get throws on negative index", () => {
  const builder = new PathBuilder([p(0, 0), p(10, 10)]);

  assertThrows(
    () => builder.get(-1),
    Error,
    "Index -1 out of bounds: 0..1",
  );
});

Deno.test("get throws on index >= length", () => {
  const builder = new PathBuilder([p(0, 0), p(10, 10)]);

  assertThrows(
    () => builder.get(2),
    Error,
    "Index 2 out of bounds: 0..1",
  );
});

Deno.test("get throws on index way out of bounds", () => {
  const builder = new PathBuilder([p(0, 0), p(10, 10)]);

  assertThrows(
    () => builder.get(100),
    Error,
    "Index 100 out of bounds: 0..1",
  );
});

Deno.test("tryGet returns point at valid index", () => {
  const builder = new PathBuilder([p(0, 0), p(10, 10), p(20, 20)]);

  assertEquals(builder.tryGet(0), p(0, 0));
  assertEquals(builder.tryGet(1), p(10, 10));
  assertEquals(builder.tryGet(2), p(20, 20));
});

Deno.test("tryGet returns undefined for negative index", () => {
  const builder = new PathBuilder([p(0, 0), p(10, 10)]);

  assertEquals(builder.tryGet(-1), undefined);
});

Deno.test("tryGet returns undefined for index >= length", () => {
  const builder = new PathBuilder([p(0, 0), p(10, 10)]);

  assertEquals(builder.tryGet(2), undefined);
});

Deno.test("tryGet returns undefined for way out of bounds index", () => {
  const builder = new PathBuilder([p(0, 0), p(10, 10)]);

  assertEquals(builder.tryGet(100), undefined);
});

Deno.test("getCyclic returns point with positive index", () => {
  const builder = new PathBuilder([p(0, 0), p(10, 10), p(20, 20)]);

  assertEquals(builder.getCyclic(0), p(0, 0));
  assertEquals(builder.getCyclic(1), p(10, 10));
  assertEquals(builder.getCyclic(2), p(20, 20));
  assertEquals(builder.getCyclic(3), p(0, 0));
  assertEquals(builder.getCyclic(4), p(10, 10));
  assertEquals(builder.getCyclic(5), p(20, 20));
});

Deno.test("getCyclic returns point with negative index", () => {
  const builder = new PathBuilder([p(0, 0), p(10, 10), p(20, 20)]);

  assertEquals(builder.getCyclic(-1), p(20, 20));
  assertEquals(builder.getCyclic(-2), p(10, 10));
  assertEquals(builder.getCyclic(-3), p(0, 0));
  assertEquals(builder.getCyclic(-4), p(20, 20));
});

Deno.test("getCyclic throws on empty points", () => {
  const builder = new PathBuilder([]);

  assertThrows(
    () => builder.getCyclic(0),
    Error,
    "No points in path",
  );
});

Deno.test("indexOf returns correct index", () => {
  const point1 = p(0, 0);
  const point2 = p(10, 10);
  const point3 = p(20, 20);
  const builder = new PathBuilder([point1, point2, point3]);

  assertEquals(builder.indexOf(point1), 0);
  assertEquals(builder.indexOf(point2), 1);
  assertEquals(builder.indexOf(point3), 2);
});

Deno.test("indexOf returns -1 for non-existent point", () => {
  const builder = new PathBuilder([p(0, 0), p(10, 10), p(20, 20)]);
  const other = p(30, 30);

  assertEquals(builder.indexOf(other), -1);
});

Deno.test("build() with no rounding produces simple path", async (t) => {
  const builder = new PathBuilder([p(0, 0), p(10, 0), p(10, 10)]);
  const result = builder.build().toString();

  await t.assertSnapshot(result);
});

Deno.test("build() with single point", async (t) => {
  const builder = new PathBuilder([p(5, 5)]);
  const result = builder.build().toString();

  await t.assertSnapshot(result);
});

Deno.test("build() with two points", async (t) => {
  const builder = new PathBuilder([p(0, 0), p(10, 10)]);
  const result = builder.build().toString();

  await t.assertSnapshot(result);
});

Deno.test("build() with closed path", async (t) => {
  const builder = new PathBuilder([p(0, 0), p(10, 0), p(10, 10)]).withClosed();
  const result = builder.build().toString();

  await t.assertSnapshot(result);
});

Deno.test("build() with empty points array", () => {
  const builder = new PathBuilder([]);

  assertThrows(
    () => builder.build(),
    Error,
    "Cannot read properties of undefined",
  );
});

Deno.test("getCyclic with single point", () => {
  const builder = new PathBuilder([p(5, 5)]);

  assertEquals(builder.getCyclic(0), p(5, 5));
  assertEquals(builder.getCyclic(1), p(5, 5));
  assertEquals(builder.getCyclic(-1), p(5, 5));
  assertEquals(builder.getCyclic(100), p(5, 5));
  assertEquals(builder.getCyclic(-100), p(5, 5));
});

Deno.test("push preserves the points given to the constructor", () => {
  const points = [p(0, 0), p(10, 10)];
  const builder = new PathBuilder(points).push(p(20, 20));

  assertEquals(points, [p(0, 0), p(10, 10)]);
  assertEquals(builder.points, [p(0, 0), p(10, 10), p(20, 20)]);
});

Deno.test("multiple push calls chain into one builder", () => {
  const builder = new PathBuilder([p(0, 0)])
    .push(p(10, 10))
    .push(p(20, 20))
    .push(p(30, 30));

  assertEquals(builder.points, [p(0, 0), p(10, 10), p(20, 20), p(30, 30)]);
});

Deno.test("buildSegments() returns an M segment for the start point followed by an L segment per point", () => {
  const builder = new ExposedPathBuilder([p(0, 0), p(10, 0), p(10, 10)]);

  assertEquals(builder.segments(), [
    ["M", 0, 0],
    ["L", 0, 0],
    ["L", 10, 0],
    ["L", 10, 10],
  ]);
});

Deno.test("buildSegments() with a single point returns M and L for that point", () => {
  assertEquals(new ExposedPathBuilder([p(5, 5)]).segments(), [
    ["M", 5, 5],
    ["L", 5, 5],
  ]);
});

Deno.test("buildSegments() never includes the closing Z; array() appends it when closed", () => {
  const open = new ExposedPathBuilder([p(0, 0), p(10, 10)]);
  const closed = open.withClosed();

  assertEquals(closed.segments().at(-1), ["L", 10, 10]);
  assertEquals(open.array().at(-1), ["L", 10, 10]);
  assertEquals(closed.array().at(-1), ["Z"]);
});

Deno.test("buildSegments() throws on empty points", () => {
  assertThrows(
    () => new ExposedPathBuilder([]).segments(),
    TypeError,
    "Cannot read properties of undefined",
  );
});

Deno.test("array() returns all segments, including Z for a closed path", () => {
  const builder = new PathBuilder([p(0, 0), p(10, 0), p(10, 10)]).withClosed();

  assertEquals(builder.array(), [
    ["M", 0, 0],
    ["L", 0, 0],
    ["L", 10, 0],
    ["L", 10, 10],
    ["Z"],
  ]);
});

// Type-level tests: these only need to compile. `deno test` and `deno check`
// type-check this file, so a type error here fails the suite.

/** Compile-time assignability: resolves to `true` when `A` is assignable to `B`. */
type Extends<A, B> = A extends B ? true : false;

function acceptsPathArray(_segments: PathArray): void {}
function acceptsSvgPathArray(_d: PathArrayAlias): void {}
function acceptsIntersectionPath(_p: Path): void {}

Deno.test("PathArray is assignable to svg.js PathArrayAlias and path-intersection Path", () => {
  const segments: PathArray = new PathBuilder([p(0, 0), p(10, 10)])
    .withClosed()
    .array();

  // svg.js, multi-dimensional variant:
  assertType<Extends<PathSegment, PathCommand>>(true);
  assertType<Extends<PathArray, PathCommand[]>>(true);
  assertType<Extends<PathArray, PathArrayAlias>>(true);
  // path-intersection:
  assertType<Extends<PathSegment, PathComponent>>(true);
  assertType<Extends<PathArray, PathComponent[]>>(true);
  assertType<Extends<PathArray, Path>>(true);

  acceptsPathArray(segments);
  acceptsSvgPathArray(segments);
  acceptsIntersectionPath(segments);
});

Deno.test("PathArray rejects segments that are not valid path commands", () => {
  // @ts-expect-error: "X" is not a path command letter
  acceptsPathArray([["X", 1, 2]]);
  // @ts-expect-error: "M" requires exactly two numbers
  acceptsPathArray([["M", 1]]);
  // @ts-expect-error: segment arguments must be numbers, not strings
  acceptsPathArray([["L", "10", 10]]);
});
