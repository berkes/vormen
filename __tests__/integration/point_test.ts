import { assert, assertStringIncludes } from "@std/assert";
import { Drawing, Point } from "@berkes/vormen";

Deno.test("Point.element() adds a recognizable zero-travel dot to a Drawing", () => {
  const drawing = new Drawing().withSize(30, 40);
  const canvas = drawing.build();

  canvas.add(new Point(10, 20).element());

  const svg = drawing.svg();
  assertStringIncludes(svg, "<path");
  assertStringIncludes(svg, 'class="dot"');
  assertStringIncludes(svg, 'd="M 10 20 L 10 20"');
  assertStringIncludes(svg, 'fill="none"');
  assertStringIncludes(svg, 'stroke="black"');
  assertStringIncludes(svg, 'stroke-width="1"');
  assertStringIncludes(svg, 'stroke-linecap="round"');
});

Deno.test("Point.debug() adds debug output without creating a plottable dot", () => {
  const drawing = new Drawing().withSize(30, 40);
  const canvas = drawing.build();

  canvas.svg(new Point(10, 20).debug());

  const svg = drawing.svg();
  assertStringIncludes(svg, '<g class="debug-point"');
  assertStringIncludes(svg, 'd="M 10 20 L 10 20"');
  assertStringIncludes(svg, 'stroke="red"');
  assertStringIncludes(svg, 'stroke-width="1"');
  assertStringIncludes(svg, 'stroke-linecap="round"');
  assert(!svg.includes('class="dot"'));
  assert(!svg.includes("<text"));
});
