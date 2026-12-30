import { Drawing, Line, Point } from "@berkes/vormen";

Deno.test("Line.element() adds a configurable native line to a Drawing", async (t) => {
  const drawing = new Drawing().withSize(30, 40);
  const canvas = drawing.build();
  const line = new Line(new Point(1, 2), new Point(11, 12));

  canvas.add(line.element({ color: "#123456", strokeWidth: 2.5 }));

  await t.assertSnapshot(drawing.svg());
});
