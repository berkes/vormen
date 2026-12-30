import { assertEquals, assertStringIncludes } from "@std/assert";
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

Deno.test("Grid.debug() works before svg.js has an initialized window", async () => {
  const gridModule = new URL("../../src/grid/grid.ts", import.meta.url).href;
  const command = new Deno.Command(Deno.execPath(), {
    args: [
      "eval",
      `import { Grid } from "${gridModule}"; const grid = new Grid().withSize(20, 20).withCols(2).withRows(2); console.log(grid.debug());`,
    ],
    cwd: new URL("../..", import.meta.url).pathname,
  });

  const { code, stdout, stderr } = await command.output();
  const stderrText = new TextDecoder().decode(stderr);
  assertEquals(code, 0, stderrText);

  const svg = new TextDecoder().decode(stdout);
  assertStringIncludes(svg, '<g xmlns="http://www.w3.org/2000/svg">');
  assertStringIncludes(svg, 'stroke="hsl(211, 70%, 70%)"');
  assertStringIncludes(svg, 'stroke-dasharray="5 1"');
});
