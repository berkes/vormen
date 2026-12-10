/**
 * Unit tests for HobbyPathBuilder.
 *
 * These tests only cover our own implementation: the flattening of the curve
 * into L segments, the segment-length setting, the command letters and the
 * builder immutability. The correctness of the Hobby algorithm itself is
 * covered by the hobby-curve package and is not tested here.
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

// Lengths of all L segments in a PathArray
function segmentLengths(segments: PathArray): number[] {
  const lengths: number[] = [];
  let prev: [number, number] | undefined;
  for (const [command, x, y] of segments) {
    if (command === "M" || command === "L") {
      if (prev !== undefined) {
        lengths.push(Math.sqrt((x - prev[0]) ** 2 + (y - prev[1]) ** 2));
      }
      prev = [x, y];
    }
  }
  return lengths;
}

Deno.test("withSegmentLength returns a distinct builder and leaves the original unchanged", () => {
  const builder = new ExposedHobbyPathBuilder([p(0, 0), p(10, 0)]);
  const result = builder.withSegmentLength(2);

  assertNotStrictEquals(result, builder);
  assertEquals(segmentLengths(builder.segments()).length, 10);
  assertEquals(segmentLengths(result.segments()).length, 5);
});

Deno.test("segment length defaults to 1", () => {
  const builder = new ExposedHobbyPathBuilder([p(0, 0), p(10, 0)]);
  const lengths = segmentLengths(builder.segments());

  assertEquals(lengths.length, 10);
  for (const length of lengths) {
    assert(Math.abs(length - 1) < 1e-9, `expected length 1, got ${length}`);
  }
});

Deno.test("withSegmentLength sets the length of each L segment", () => {
  const builder = new ExposedHobbyPathBuilder([p(0, 0), p(10, 0)])
    .withSegmentLength(2.5);
  const lengths = segmentLengths(builder.segments());

  assertEquals(lengths.length, 4);
  for (const length of lengths) {
    assert(Math.abs(length - 2.5) < 1e-9, `expected length 2.5, got ${length}`);
  }
});

Deno.test("no L segment is longer than the configured segment length", () => {
  const points = [p(0, 0), p(30, 10), p(10, 40), p(50, 50)];
  for (const segmentLength of [1, 3, 7]) {
    const segments = new ExposedHobbyPathBuilder(points)
      .withSegmentLength(segmentLength)
      .segments();
    for (const length of segmentLengths(segments)) {
      assert(
        length <= segmentLength + 1e-9,
        `segment length ${length} exceeds ${segmentLength}`,
      );
    }
  }
});

Deno.test("larger segment length produces fewer segments", () => {
  const points = [p(0, 0), p(30, 10), p(10, 40), p(50, 50)];
  const fine = new ExposedHobbyPathBuilder(points).withSegmentLength(0.5)
    .segments();
  const coarse = new ExposedHobbyPathBuilder(points).withSegmentLength(5)
    .segments();

  assert(coarse.length < fine.length);
});

Deno.test("buildSegments() emits only an M segment followed by L segments", () => {
  const segments = new ExposedHobbyPathBuilder([
    p(0, 0),
    p(10, 0),
    p(10, 10),
    p(0, 10),
  ]).segments();

  assertEquals(segments[0], ["M", 0, 0]);
  for (const [command] of segments.slice(1)) {
    assertEquals(command, "L");
  }
});

Deno.test("buildSegments() never includes Z; array() appends it when closed", () => {
  const open = new ExposedHobbyPathBuilder([p(0, 0), p(10, 0), p(10, 10)]);
  const closed = open.withClosed(true);

  assertEquals(open.segments().at(-1)![0], "L");
  assertEquals(open.array().at(-1)![0], "L");
  assertEquals(closed.array().at(-1), ["Z"]);
});

Deno.test("array() contains only M, L and Z commands", () => {
  const builder = new HobbyPathBuilder([p(0, 0), p(10, 0), p(10, 10)])
    .withSegmentLength(2)
    .withClosed(true);

  for (const [command] of builder.array()) {
    assert(["M", "L", "Z"].includes(command), `unexpected command ${command}`);
  }
});

Deno.test("points getter returns the original points, not the segment points", () => {
  const points = [p(0, 0), p(10, 0), p(10, 10)];
  const builder = new ExposedHobbyPathBuilder(points).withSegmentLength(0.5);

  assertEquals(builder.points, points);
  assert(builder.segments().length > points.length);
});

Deno.test("closed path ends at the start point before the Z", () => {
  const builder = new HobbyPathBuilder([p(0, 0), p(10, 0), p(10, 10)])
    .withClosed(true);
  const segments = builder.array();

  const lastLine = segments.filter(([command]) => command === "L").at(-1)!;
  assertEquals([lastLine[1], lastLine[2]], [0, 0]);
  assertEquals(segments.at(-1), ["Z"]);
});

Deno.test("copies keep the segment length when chained through base-class methods", () => {
  const builder = new ExposedHobbyPathBuilder([p(0, 0), p(10, 0), p(10, 10)])
    .withSegmentLength(2);

  const closed = builder.withClosed(true);
  assertNotStrictEquals(closed, builder);
  assert(closed instanceof HobbyPathBuilder);
  for (const length of segmentLengths(closed.array().slice(0, -1))) {
    assert(length <= 2 + 1e-9, `segment length ${length} exceeds 2`);
  }

  const pushed = builder.push(p(20, 10));
  assertNotStrictEquals(pushed, builder);
  assert(pushed instanceof HobbyPathBuilder);
  for (const length of segmentLengths(pushed.segments())) {
    assert(length <= 2 + 1e-9, `segment length ${length} exceeds 2`);
  }
});

Deno.test("chain multiple builder methods", () => {
  const builder = new HobbyPathBuilder([p(0, 0), p(10, 0)])
    .withSegmentLength(2)
    .withClosed(true)
    .push(p(20, 10));

  assertEquals(builder.points, [p(0, 0), p(10, 0), p(20, 10)]);
  assertEquals(builder.array().at(-1), ["Z"]);
});

Deno.test("HobbyPathBuilder created from PathBuilder points", () => {
  const linear = new PathBuilder([p(0, 0), p(10, 0), p(10, 10)]);
  const hobby = new HobbyPathBuilder(linear.points).withSegmentLength(2);

  assertEquals(hobby.points, linear.points);
  assertEquals(hobby.start, p(0, 0));
  assertEquals(hobby.end, p(10, 10));
});

Deno.test("build() with default segment length on a straight line", async (t) => {
  const builder = new HobbyPathBuilder([p(0, 0), p(4, 0)]);

  await t.assertSnapshot(builder.build());
});

Deno.test("build() on a curve with default segment length", async (t) => {
  const builder = new HobbyPathBuilder([
    p(0, 0),
    p(10, 0),
    p(10, 10),
    p(0, 10),
  ]);

  await t.assertSnapshot(builder.build());
});

Deno.test("build() with custom segment length", async (t) => {
  const builder = new HobbyPathBuilder([p(0, 0), p(10, 0), p(10, 10)])
    .withSegmentLength(5);

  await t.assertSnapshot(builder.build());
});

Deno.test("build() with closed path", async (t) => {
  const builder = new HobbyPathBuilder([p(0, 0), p(10, 0), p(10, 10), p(0, 10)])
    .withSegmentLength(2)
    .withClosed(true);

  await t.assertSnapshot(builder.build());
});
