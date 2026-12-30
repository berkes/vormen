import { assertStringIncludes } from "@std/assert";
import { Drawing, Grid } from "@berkes/vormen";

Deno.test("Grid.debug() returns a debug SVG string that can be added to a drawing", () => {
  const drawing = new Drawing().withSize(20, 20);
  const canvas = drawing.build();
  const grid = new Grid().withSize(20, 20).withCols(2).withRows(2);

  canvas.svg(grid.debug());

  const svg = drawing.svg();
  assertStringIncludes(svg, '<g xmlns="http://www.w3.org/2000/svg">');
  assertStringIncludes(svg, 'stroke="hsl(211, 70%, 70%)"');
  assertStringIncludes(svg, 'stroke-dasharray="5 1"');
});
