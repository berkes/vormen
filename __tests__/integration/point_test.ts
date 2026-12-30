import { Drawing, Point } from "@berkes/vormen";

Deno.test("Point.element() adds a recognizable zero-travel dot to a Drawing", async (t) => {
  const drawing = new Drawing().withSize(30, 40);
  const canvas = drawing.build();

  canvas.add(new Point(10, 20).element());

  await t.assertSnapshot(drawing.svg());
});

Deno.test("Point.debug() adds debug output without creating a plottable dot", async (t) => {
  const drawing = new Drawing().withSize(30, 40);
  const canvas = drawing.build();

  canvas.svg(new Point(10, 20).debug());

  await t.assertSnapshot(drawing.svg());
});
