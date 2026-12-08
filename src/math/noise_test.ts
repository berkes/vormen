import { assert, assertEquals, assertNotEquals } from "@std/assert";
import { Noise } from "./noise.ts";

/**
 * Noise is seeded, and therefore deterministic: we can test against
 * known outcomes.
 */

Deno.test("Noise get() is deterministic for the same seed", () => {
  assertEquals(new Noise("seed").get(1, 2), 0.23526496123584156);
  assertEquals(new Noise("seed").get(1, 2), new Noise("seed").get(1, 2));
});

Deno.test("Noise get() differs for different seeds", () => {
  assertNotEquals(new Noise("seed").get(1, 2), new Noise("other").get(1, 2));
});

Deno.test("Noise get() defaults the axis scale to 1.0", () => {
  const noise = new Noise("seed");
  assertEquals(noise.get(1, 2), noise.get(1, 2, 1.0));
});

Deno.test("Noise get() applies the axis scale to both coordinates", () => {
  const noise = new Noise("seed");
  assertEquals(noise.get(2, 4, 0.5), noise.get(1, 2));
});

Deno.test("Noise get() stays within [-1, 1]", () => {
  const noise = new Noise("grid");
  for (let x = 0; x < 50; x += 0.37) {
    for (let y = 0; y < 50; y += 0.41) {
      const value = noise.get(x, y);
      assert(value >= -1 && value <= 1, `noise value ${value} out of range`);
    }
  }
});
