/**
 * Unit tests for RoundedPathBuilder.
 */
import { RoundedPathBuilder } from "./rounded_path_builder.ts";
import { type PathArray, PathBuilder } from "./path_builder.ts";
import { Point } from "../primitives/point.ts";
import { assert, assertEquals, assertNotStrictEquals } from "@std/assert";

// Helper to create points for readability
const p = (x: number, y: number) => new Point(x, y);

// Exposes the protected buildSegments() seam for testing.
class ExposedRoundedPathBuilder extends RoundedPathBuilder {
  segments(): PathArray {
    return this.buildSegments();
  }
}

Deno.test("withRounding returns a distinct builder and leaves the original unchanged", () => {
  const builder = new RoundedPathBuilder([p(0, 0), p(10, 0), p(10, 10)]);
  const result = builder.withRounding(5);

  assertNotStrictEquals(result, builder);
  assertEquals(builder.build().pathData(), "M0 0L10 0Q10 0,10 0L10 10");
  assertEquals(result.build().pathData(), "M0 0L5 0Q10 0,10 5L10 10");
});

Deno.test("withRoundingConstrained returns a distinct builder and leaves the original unchanged", () => {
  // Points less than radius * 2 apart, so constraining shrinks the radius.
  const builder = new RoundedPathBuilder([p(0, 0), p(1, 0), p(2, 0)])
    .withRounding(5);
  const result = builder.withRoundingConstrained();

  assertNotStrictEquals(result, builder);
  assert(result.build().pathData() !== builder.build().pathData());
});

Deno.test("withRoundingUnconstrained undoes a previous withRoundingConstrained", () => {
  const builder = new RoundedPathBuilder([p(0, 0), p(1, 0), p(2, 0)])
    .withRounding(5)
    .withRoundingConstrained();
  const result = builder.withRoundingUnconstrained();

  assertNotStrictEquals(result, builder);
  assertEquals(
    result.build().pathData(),
    new RoundedPathBuilder([p(0, 0), p(1, 0), p(2, 0)])
      .withRounding(5).build().pathData(),
  );
});

Deno.test("copies keep the rounding when chained through base-class methods", () => {
  const builder = new RoundedPathBuilder([p(0, 0), p(10, 0), p(10, 10)])
    .withRounding(4);

  const closed = builder.withClosed();
  assertNotStrictEquals(closed, builder);
  assert(closed instanceof RoundedPathBuilder);
  assertEquals(builder.build().pathData().includes("Z"), false);
  assert(closed.build().pathData().includes("Q"));
  assert(closed.build().pathData().includes("Z"));

  const pushed = builder.push(p(20, 10));
  assertNotStrictEquals(pushed, builder);
  assert(pushed instanceof RoundedPathBuilder);
  assert(pushed.build().pathData().includes("Q"));
});

Deno.test("withSorted returns a distinct RoundedPathBuilder with Hilbert-sorted points and keeps the rounding", () => {
  // Scrambled 4x4 lattice subset; canonical Hilbert order of these points
  // is (0,0), (1,0), (1,1), (0,1), (3,0)
  const builder = new RoundedPathBuilder([
    p(3, 0),
    p(0, 1),
    p(1, 0),
    p(0, 0),
    p(1, 1),
  ]).withRounding(0.5);
  const sorted = builder.withSorted();

  assertNotStrictEquals(sorted, builder);
  assert(sorted instanceof RoundedPathBuilder);
  assertEquals(sorted.points, [p(0, 0), p(1, 0), p(1, 1), p(0, 1), p(3, 0)]);
  assert(sorted.build().pathData().includes("Q"));
  assertEquals(builder.points, [p(3, 0), p(0, 1), p(1, 0), p(0, 0), p(1, 1)]);
});

Deno.test("chain multiple builder methods", () => {
  const builder = new RoundedPathBuilder([p(0, 0), p(10, 10)])
    .withRounding(5)
    .withRoundingConstrained()
    .withClosed()
    .push(p(20, 0));

  assertEquals(builder.points, [p(0, 0), p(10, 10), p(20, 0)]);
});

Deno.test("build() with rounding on square path", async (t) => {
  const builder = new RoundedPathBuilder([
    p(0, 0),
    p(10, 0),
    p(10, 10),
    p(0, 10),
  ])
    .withRounding(2);
  const result = builder.build().pathData();

  await t.assertSnapshot(result);
});

Deno.test("build() with rounding on triangle path", async (t) => {
  const builder = new RoundedPathBuilder([p(0, 0), p(10, 0), p(5, 10)])
    .withRounding(1);
  const result = builder.build().pathData();

  await t.assertSnapshot(result);
});

Deno.test("build() with rounding and closed path", async (t) => {
  const builder = new RoundedPathBuilder([
    p(0, 0),
    p(10, 0),
    p(10, 10),
    p(0, 10),
  ])
    .withRounding(2)
    .withClosed();
  const result = builder.build().pathData();

  await t.assertSnapshot(result);
});

Deno.test("build() with constrained rounding reduces radius", async (t) => {
  const builder = new RoundedPathBuilder([p(0, 0), p(1, 0), p(10, 0)])
    .withRounding(5)
    .withRoundingConstrained();
  const result = builder.build().pathData();

  await t.assertSnapshot(result);
});

Deno.test("build() with constrained rounding on very close points", async (t) => {
  const builder = new RoundedPathBuilder([p(0, 0), p(0.1, 0), p(0.2, 0)])
    .withRounding(10)
    .withRoundingConstrained();
  const result = builder.build().pathData();

  await t.assertSnapshot(result);
});

Deno.test("RoundedPathBuilder created from PathBuilder points", async (t) => {
  const linear = new PathBuilder([p(0, 0), p(10, 0), p(10, 10)]);
  const rounded = new RoundedPathBuilder(linear.points).withRounding(1);

  assertEquals(rounded.points, linear.points);
  assertEquals(rounded.start, p(0, 0));
  assertEquals(rounded.end, p(10, 10));

  await t.assertSnapshot(rounded.build().pathData());
});

Deno.test("PathBuilder created from RoundedPathBuilder points", () => {
  const rounded = new RoundedPathBuilder([p(0, 0), p(10, 0), p(10, 10)])
    .withRounding(1);
  const linear = new PathBuilder(rounded.points);

  assertEquals(linear.points, [p(0, 0), p(10, 0), p(10, 10)]);
});

Deno.test("buildSegments() returns M/L/Q segments; array() appends Z when closed", () => {
  const builder = new ExposedRoundedPathBuilder([
    p(0, 0),
    p(10, 0),
    p(10, 10),
    p(0, 10),
  ])
    .withRounding(2)
    .withClosed();

  assertEquals(builder.segments(), [
    ["M", 0, 2],
    ["L", 0, 2],
    ["Q", 0, 0, 2, 0],
    ["L", 8, 0],
    ["Q", 10, 0, 10, 2],
    ["L", 10, 8],
    ["Q", 10, 10, 8, 10],
    ["L", 2, 10],
    ["Q", 0, 10, 0, 8],
  ]);
  assertEquals(builder.array().at(-1), ["Z"]);
  assertEquals(
    builder.build().pathData(),
    "M0 2L0 2Q0 0,2 0L8 0Q10 0,10 2L10 8Q10 10,8 10L2 10Q0 10,0 8Z",
  );
});

Deno.test("open path keeps begin and end at their exact start and end points", () => {
  const builder = new ExposedRoundedPathBuilder([
    p(0, 0),
    p(10, 0),
    p(10, 10),
    p(0, 10),
  ])
    .withRounding(2);

  // Begin and end do not bend towards each other as if the path were closed.
  assertEquals(builder.segments()[0], ["M", 0, 0]);
  assertEquals(builder.segments().at(-1), ["L", 0, 10]);
  assertEquals(
    builder.build().pathData(),
    "M0 0L8 0Q10 0,10 2L10 8Q10 10,8 10L0 10",
  );
});

Deno.test("translate returns a distinct builder with all points offset", () => {
  const builder = new RoundedPathBuilder([p(0, 0), p(10, 0), p(10, 10)])
    .withRounding(2);
  const result = builder.translate(5, 3);

  assertNotStrictEquals(result, builder);
  assertEquals(result.points, [p(5, 3), p(15, 3), p(15, 13)]);
  // Original is unchanged
  assertEquals(builder.points, [p(0, 0), p(10, 0), p(10, 10)]);
});

Deno.test("translate preserves rounding configuration", () => {
  const builder = new RoundedPathBuilder([p(0, 0), p(10, 0), p(10, 10)])
    .withRounding(2)
    .withRoundingConstrained();
  const result = builder.translate(5, 5);

  assert(result.build().pathData().includes("Q"));
});

Deno.test("translate chains with other builder methods", () => {
  const builder = new RoundedPathBuilder([p(0, 0), p(10, 0)])
    .translate(5, 5)
    .withRounding(1)
    .push(p(20, 5));

  assertEquals(builder.points, [p(5, 5), p(15, 5), p(20, 5)]);
});
