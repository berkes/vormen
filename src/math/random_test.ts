import { assertEquals, assertThrows } from "@std/assert";
import { Random } from "./random.ts";
import { assertAlmostEquals } from "@std/assert/almost-equals";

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
