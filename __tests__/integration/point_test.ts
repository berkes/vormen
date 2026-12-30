import { assertStringIncludes } from "@std/assert";
import { Drawing, Point } from "@berkes/vormen";

Deno.test("Point.svg() adds a recognizable zero-travel dot to a Drawing", () => {
  const drawing = new Drawing().withSize(30, 40);
  const canvas = drawing.build();

  canvas.svg(new Point(10, 20).svg());

  const svg = drawing.svg();
  assertStringIncludes(svg, '<path class="dot"');
  assertStringIncludes(svg, 'd="M 10 20 L 10 20"');
  assertStringIncludes(svg, 'fill="none"');
  assertStringIncludes(svg, 'stroke="black"');
  assertStringIncludes(svg, 'stroke-width="1"');
  assertStringIncludes(svg, 'stroke-linecap="round"');
});
