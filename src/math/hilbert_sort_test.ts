/**
 * Unit tests for hilbertSort.
 */
import { hilbertSort } from "./hilbert_sort.ts";
import { Point } from "../primitives/point.ts";
import { assert, assertEquals } from "@std/assert";
import type { Position } from "../interfaces/position.ts";

// Helper to create points for readability
const p = (x: number, y: number) => new Point(x, y);

Deno.test("hilbertSort orders a 4x4 lattice in the canonical Hilbert curve order", () => {
  // Hand-worked from the definition of the order-2 Hilbert curve
  // (https://en.wikipedia.org/wiki/Hilbert_curve): on a 4x4 grid the curve
  // visits the cells in this exact sequence.
  const expected = [
    p(0, 0),
    p(1, 0),
    p(1, 1),
    p(0, 1),
    p(0, 2),
    p(0, 3),
    p(1, 3),
    p(1, 2),
    p(2, 2),
    p(2, 3),
    p(3, 3),
    p(3, 2),
    p(3, 1),
    p(2, 1),
    p(2, 0),
    p(3, 0),
  ];

  // All 16 lattice points in scrambled order
  const scrambled = [
    p(3, 0),
    p(1, 2),
    p(0, 0),
    p(2, 3),
    p(0, 3),
    p(3, 2),
    p(1, 0),
    p(2, 1),
    p(0, 2),
    p(3, 3),
    p(2, 0),
    p(1, 1),
    p(0, 1),
    p(2, 2),
    p(3, 1),
    p(1, 3),
  ];

  assertEquals(hilbertSort(scrambled), expected);
});

Deno.test("hilbertSort is stable: points that quantize to the same cell keep their original order", () => {
  const a = p(0, 0);
  const b = p(0.0001, 0); // same grid cell as a for this bounding box
  const c = p(10, 0);

  // b precedes a in the input, so it must still precede a in the output
  assertEquals(hilbertSort([c, b, a]), [b, a, c]);
});

Deno.test("hilbertSort handles negative and offset coordinates and does not modify the input", () => {
  const input = [p(-90, -50), p(-100, -50), p(-100, -40), p(-90, -40)];
  const copy = [...input];

  // On the offset 2x2 lattice the canonical order is (min,min), (min,max),
  // (max,max), (max,min)
  assertEquals(hilbertSort(input), [
    p(-100, -50),
    p(-100, -40),
    p(-90, -40),
    p(-90, -50),
  ]);
  assertEquals(input, copy);
});

Deno.test("hilbertSort handles anything with coordinates", () => {
  class Circle implements Position {
    constructor(public x: number, public y: number, _radius: number = 10) {}
  }
  const input = [new Circle(-90, -50)];

  assertEquals(hilbertSort(input), [
    new Circle(-90, -50),
  ]);
});

Deno.test("hilbertSort returns a copy for empty and single-point inputs", () => {
  assertEquals(hilbertSort([]), []);
  const single = [p(5, 5)];
  const result = hilbertSort(single);
  assertEquals(result, single);
  assert(result !== single);
});
