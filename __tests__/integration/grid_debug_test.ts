import { assertEquals } from "@std/assert";
import { Drawing, Grid } from "@berkes/vormen";

Deno.test("Grid.debug() returns a debug SVG string that can be added to a drawing", async (t) => {
  const drawing = new Drawing().withSize(20, 20);
  const canvas = drawing.build();
  const grid = new Grid().withSize(20, 20).withCols(2).withRows(2);

  canvas.svg(grid.debug());

  await t.assertSnapshot(drawing.svg());
});

Deno.test("Grid.debug() works before svg.js has an initialized window", async (t) => {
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

  await t.assertSnapshot(new TextDecoder().decode(stdout));
});
