/**
 * Unit tests for HobbyPathBuilder.
 *
 * These tests only cover our own implementation: the wiring of the bezier
 * segments returned by hobby-curve into M/C commands, the closed-path
 * handling and the builder immutability. The correctness of the Hobby
 * algorithm itself is covered by the hobby-curve package and is not tested
 * here.
 */
import { HobbyPathBuilder } from "./hobby_path_builder.ts";
import { type PathArray, PathBuilder } from "./path_builder.ts";
import { Point } from "../primitives/point.ts";
import { assert, assertEquals, assertNotStrictEquals } from "@std/assert";

// Helper to create points for readability
const p = (x: number, y: number) => new Point(x, y);

// Exposes the protected buildSegments() seam for testing.
class ExposedHobbyPathBuilder extends HobbyPathBuilder {
  segments(): PathArray {
    return this.buildSegments();
  }
}

Deno.test("buildSegments() emits an M segment followed by one C segment per bezier", () => {
  const segments = new ExposedHobbyPathBuilder([
    p(0, 0),
    p(10, 0),
    p(10, 10),
    p(0, 10),
  ]).segments();

  assertEquals(segments[0], ["M", 0, 0]);
  assertEquals(segments.length, 4); // M + 3 C segments for 4 open points
  for (const segment of segments.slice(1)) {
    assertEquals(segment[0], "C");
    assertEquals(segment.length, 7); // command + 6 numbers
  }
});

Deno.test("buildSegments() never includes Z; array() appends it when closed", () => {
  const open = new ExposedHobbyPathBuilder([p(0, 0), p(10, 0), p(10, 10)]);
  const closed = open.withClosed();

  assertEquals(open.segments().at(-1)![0], "C");
  assertEquals(open.array().at(-1)![0], "C");
  assertEquals(closed.array().at(-1), ["Z"]);
});

Deno.test("array() contains only M, C and Z commands", () => {
  const builder = new HobbyPathBuilder([p(0, 0), p(10, 0), p(10, 10)])
    .withClosed();

  for (const [command] of builder.array()) {
    assert(["M", "C", "Z"].includes(command), `unexpected command ${command}`);
  }
});

Deno.test("points getter returns the original points, not the bezier points", () => {
  const points = [p(0, 0), p(10, 0), p(10, 10)];
  const builder = new HobbyPathBuilder(points);

  assertEquals(builder.points, points);
});

Deno.test("closed path is cyclic: the last C segment ends at the start point", () => {
  const builder = new HobbyPathBuilder([p(0, 0), p(10, 0), p(10, 10)])
    .withClosed();
  const segments = builder.array();

  const lastCurve = segments.filter(([command]) => command === "C").at(-1)!;
  assertEquals([lastCurve[5], lastCurve[6]], [0, 0]);
  assertEquals(segments.at(-1), ["Z"]);
});

Deno.test("withClosed returns a distinct builder and leaves the original unchanged", () => {
  const builder = new HobbyPathBuilder([p(0, 0), p(10, 0), p(10, 10)]);
  const closed = builder.withClosed();

  assertNotStrictEquals(closed, builder);
  assert(closed instanceof HobbyPathBuilder);
  assert(!builder.build().toString().includes("Z"));
  assert(closed.build().toString().includes("Z"));
});

Deno.test("withSorted returns a distinct HobbyPathBuilder with Hilbert-sorted points", () => {
  // Scrambled 4x4 lattice subset; canonical Hilbert order of these points
  // is (0,0), (1,0), (1,1), (0,1), (3,0)
  const builder = new HobbyPathBuilder([
    p(3, 0),
    p(0, 1),
    p(1, 0),
    p(0, 0),
    p(1, 1),
  ]);
  const sorted = builder.withSorted();

  assertNotStrictEquals(sorted, builder);
  assert(sorted instanceof HobbyPathBuilder);
  assertEquals(sorted.points, [p(0, 0), p(1, 0), p(1, 1), p(0, 1), p(3, 0)]);
  // The curve still starts at the first sorted point
  assert(sorted.build().toString().startsWith("M0 0"));
  assertEquals(builder.points, [p(3, 0), p(0, 1), p(1, 0), p(0, 0), p(1, 1)]);
});

Deno.test("push returns a distinct builder and keeps the HobbyPathBuilder type", () => {
  const builder = new HobbyPathBuilder([p(0, 0), p(10, 0)]);
  const pushed = builder.push(p(20, 10));

  assertNotStrictEquals(pushed, builder);
  assert(pushed instanceof HobbyPathBuilder);
  assertEquals(builder.points, [p(0, 0), p(10, 0)]);
  assertEquals(pushed.points, [p(0, 0), p(10, 0), p(20, 10)]);
});

Deno.test("chain multiple builder methods", () => {
  const builder = new HobbyPathBuilder([p(0, 0), p(10, 0)])
    .withClosed()
    .push(p(20, 10));

  assertEquals(builder.points, [p(0, 0), p(10, 0), p(20, 10)]);
  assertEquals(builder.array().at(-1), ["Z"]);
});

Deno.test("HobbyPathBuilder created from PathBuilder points", () => {
  const linear = new PathBuilder([p(0, 0), p(10, 0), p(10, 10)]);
  const hobby = new HobbyPathBuilder(linear.points);

  assertEquals(hobby.points, linear.points);
  assertEquals(hobby.start, p(0, 0));
  assertEquals(hobby.end, p(10, 10));
});

Deno.test("build() with two points", async (t) => {
  const builder = new HobbyPathBuilder([p(0, 0), p(10, 0)]);

  await t.assertSnapshot(builder.build().toString());
});

Deno.test("build() on a curve", async (t) => {
  const builder = new HobbyPathBuilder([
    p(0, 0),
    p(10, 0),
    p(10, 10),
    p(0, 10),
  ]);

  await t.assertSnapshot(builder.build().toString());
});

Deno.test("build() with closed path", async (t) => {
  const builder = new HobbyPathBuilder([p(0, 0), p(10, 0), p(10, 10), p(0, 10)])
    .withClosed();

  await t.assertSnapshot(builder.build().toString());
});
