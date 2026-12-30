/**
 * hilbertSort - Sort 2D points along a Hilbert space-filling curve.
 *
 * Implements the idea behind CGAL's `hilbert_sort`
 * (https://doc.cgal.org/latest/Spatial_sorting/index.html): the points'
 * bounding box is mapped onto a square grid of side n = 2^k (the smallest
 * power of two larger than the bounding box), every point is quantized to a
 * grid cell and assigned its distance along the Hilbert curve of that grid,
 * and the points are sorted by that distance. Points on the same cell keep
 * their original relative order (stable sort).
 */
import type { Position } from "../interfaces/position.ts";

/**
 * Distance along a Hilbert curve of side n (n a power of two) from the
 * origin to the cell (x, y). Classic xy2d conversion: walk the quadrants
 * from the largest to the smallest, accumulating the quadrant index.
 */
function hilbertDistance(n: number, x: number, y: number): number {
  let d = 0;
  for (let s = n >> 1; s > 0; s >>= 1) {
    const rx = (x & s) > 0 ? 1 : 0;
    const ry = (y & s) > 0 ? 1 : 0;
    d += s * s * ((3 * rx) ^ ry);
    // Rotate/flip the quadrant so the curve continues correctly
    if (ry === 0) {
      if (rx === 1) {
        x = s - 1 - x;
        y = s - 1 - y;
      }
      const t = x;
      x = y;
      y = t;
    }
  }
  return d;
}

/**
 * Sort points along a Hilbert space-filling curve through their bounding
 * box. Returns a new array; the input is not modified.
 */
export function hilbertSort<T extends Position>(points: T[]): T[] {
  if (points.length < 2) {
    return [...points];
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const point of points) {
    minX = Math.min(minX, point.x);
    minY = Math.min(minY, point.y);
    maxX = Math.max(maxX, point.x);
    maxY = Math.max(maxY, point.y);
  }

  const span = Math.max(maxX - minX, maxY - minY);
  if (span <= 0) {
    return [...points];
  }

  // Smallest power of two strictly larger than the span, so the bounding
  // box fits on an n x n grid with room to spare.
  let n = 2;
  while (n <= span) {
    n *= 2;
  }

  return points
    .map((point, index) => ({
      point,
      index,
      d: hilbertDistance(
        n,
        Math.min(n - 1, Math.floor((point.x - minX) / span * n)),
        Math.min(n - 1, Math.floor((point.y - minY) / span * n)),
      ),
    }))
    .sort((a, b) => a.d - b.d || a.index - b.index)
    .map(({ point }) => point);
}
