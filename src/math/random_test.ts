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
