import {
  assert,
  assertEquals,
  assertInstanceOf,
  assertThrows,
} from "@std/assert";
import { Random } from "./random.ts";
import { assertAlmostEquals } from "@std/assert/almost-equals";
import { Point } from "../primitives/point.ts";

/**
 * This tests Random. Which is a seeded, and therefore deterministic
 * randomizer. We can therefore test against known outcomes.
 */

const SEED = "123";

function rnd(): Random {
  return new Random(SEED);
}

Deno.test("Random between() with integers", () => {
  assertEquals(rnd().between(1, 10), 5);
});

Deno.test("Random between() with negative and positive integers", () => {
  assertEquals(rnd().between(-10, 10), 0);
});

Deno.test("Random between() with floats", () => {
  assertAlmostEquals(rnd().between(1.1, 10.1), 5.4211728);
});

Deno.test("Random weighted() returns the item whose cumulative weight passes the draw", () => {
  const distribution = new Map<string, number>([
    ["a", 0.3],
    ["b", 0.7],
  ]);
  assertEquals(rnd().weighted(distribution), "b");
});

Deno.test("Random weighted() returns the only item for a single-item distribution", () => {
  const distribution = new Map<string, number>([["a", 1.0]]);
  assertEquals(rnd().weighted(distribution), "a");
});

Deno.test("Random weighted() throws when weights do not sum to 1.0", () => {
  const distribution = new Map<string, number>([
    ["a", 0.3],
    ["b", 0.3],
  ]);
  assertThrows(
    () => rnd().weighted(distribution),
    Error,
    "Total of operation distribution must be 1.0, got 0.6",
  );
});

Deno.test("Random weighted() throws on an empty distribution", () => {
  const distribution = new Map<string, number>();
  assertThrows(
    () => rnd().weighted(distribution),
    Error,
    "Total of operation distribution must be 1.0, got 0",
  );
});

Deno.test("Random weighted() returns items proportional to their weights regardless of order", () => {
  const lowFirst = new Map<string, number>([
    ["a", 0.3],
    ["b", 0.7],
  ]);
  const highFirst = new Map<string, number>([
    ["b", 0.7],
    ["a", 0.3],
  ]);

  const countA = (distribution: Map<string, number>): number => {
    const random = new Random("123");
    let a = 0;
    const draws = 10_000;
    for (let i = 0; i < draws; i++) {
      if (random.weighted(distribution) === "a") a++;
    }
    return a / draws;
  };

  assertAlmostEquals(countA(lowFirst), 0.3, 0.05);
  assertAlmostEquals(countA(highFirst), 0.3, 0.05);
});

Deno.test("Random weighted() returns equally distributed items equally often", () => {
  const distribution = new Map<string, number>([
    ["a", 0.5],
    ["b", 0.5],
  ]);
  const random = new Random("123");
  const counts = new Map<string, number>();
  const draws = 10_000;
  for (let i = 0; i < draws; i++) {
    const item = random.weighted(distribution);
    counts.set(item, (counts.get(item) ?? 0) + 1);
  }
  assertAlmostEquals((counts.get("a") ?? 0) / draws, 0.5, 0.05);
  assertAlmostEquals((counts.get("b") ?? 0) / draws, 0.5, 0.05);
});

Deno.test("Random weighted() does not prefer items based on their position", () => {
  const itemCount = 10;
  const distribution = new Map<string, number>();
  for (let i = 0; i < itemCount; i++) {
    distribution.set(`item${i}`, 1 / itemCount);
  }

  const random = new Random("123");
  const counts = new Map<string, number>();
  const draws = 10_000;
  for (let i = 0; i < draws; i++) {
    const item = random.weighted(distribution);
    counts.set(item, (counts.get(item) ?? 0) + 1);
  }

  for (const item of distribution.keys()) {
    assertAlmostEquals((counts.get(item) ?? 0) / draws, 1 / itemCount, 0.02);
  }
});

Deno.test("Random shuffle() returns a deterministic permutation", () => {
  assertEquals(rnd().shuffle([1, 2, 3, 4, 5]), [5, 4, 2, 1, 3]);
});

Deno.test("Random shuffle() does not mutate the original array", () => {
  const items = [1, 2, 3, 4, 5];
  rnd().shuffle(items);
  assertEquals(items, [1, 2, 3, 4, 5]);
});

Deno.test("Random shuffle() returns a permutation of the input", () => {
  const shuffled = rnd().shuffle([1, 2, 3, 4, 5]);
  assertEquals([...shuffled].sort((a, b) => a - b), [1, 2, 3, 4, 5]);
});

Deno.test("Random shuffle() handles empty and single-item arrays", () => {
  assertEquals(rnd().shuffle([]), []);
  assertEquals(rnd().shuffle([42]), [42]);
});

Deno.test("Random point() returns a deterministic Point within the bbox", () => {
  const point = rnd().point({ x: 0, y: 0, width: 10, height: 20 });
  assertInstanceOf(point, Point);
  assertEquals(point.x, 5);
  assertEquals(point.y, 1);
});

Deno.test("Random point() respects the bbox offset", () => {
  const point = rnd().point({ x: 100, y: 50, width: 10, height: 5 });
  assertEquals(point.x, 105);
  assertEquals(point.y, 50);
});

Deno.test("Random point() with a float bbox returns floats within the bbox", () => {
  const point = rnd().point({ x: 0.5, y: 0.5, width: 2.5, height: 3.5 });
  assertAlmostEquals(point.x, 1.7003257882315665);
  assertAlmostEquals(point.y, 0.7194113216828555);
});

Deno.test("Random point() always lands inside the bbox", () => {
  const random = new Random("123");
  const bbox = { x: 10, y: 20, width: 100, height: 50 };
  for (let i = 0; i < 1000; i++) {
    const point = random.point(bbox);
    assert(
      point.x >= bbox.x && point.x <= bbox.x + bbox.width,
      `x ${point.x} out of bounds`,
    );
    assert(
      point.y >= bbox.y && point.y <= bbox.y + bbox.height,
      `y ${point.y} out of bounds`,
    );
  }
});
