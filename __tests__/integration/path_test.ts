/**
 * Integration test for the Path domain: builds predictable paths with
 * PathBuilder, RoundedPathBuilder and HobbyPathBuilder and draws them into
 * one SVG through our Drawing, by adding their built Path elements.
 */
import {
  Drawing,
  HobbyPathBuilder,
  PathBuilder,
  Point,
  RoundedPathBuilder,
} from "@berkes/vormen";

// Helper to create points for readability
const p = (x: number, y: number) => new Point(x, y);

// A predictable 40x40 square with its top-left corner at (x, y)
const square = (x: number, y: number) => [
  p(x, y),
  p(x + 40, y),
  p(x + 40, y + 40),
  p(x, y + 40),
];

// A predictable zigzag with its valleys on the baseline y and its peaks 20
// above it. Adjacent points are ~28.3 apart, so a rounding radius larger than
// ~14.1 only fits when constrained.
const zigzag = (y: number) => [
  p(5, y),
  p(25, y - 20),
  p(45, y),
  p(65, y - 20),
  p(85, y),
];

Deno.test("Drawing renders paths from PathBuilder and RoundedPathBuilder", async (t) => {
  const drawing = new Drawing().withSize(120, 180);
  const canvas = drawing.build();

  // Top-left: angular closed square
  const linear = new PathBuilder(square(5, 5)).withClosed();
  canvas.add(
    linear.build().element().id("linear-closed").fill("none").stroke({
      color: "black",
      width: 1,
    }),
  );

  // Top-right: rounded closed square
  const rounded = new RoundedPathBuilder(square(55, 5)).withRounding(8)
    .withClosed();
  canvas.add(
    rounded.build().element().id("rounded-closed").fill("none")
      .stroke({
        color: "black",
        width: 1,
      }),
  );

  // Bottom-left: rounded square converted from a linear builder's points
  const linearToConvert = new PathBuilder(square(5, 55)).withClosed();
  const converted = new RoundedPathBuilder(linearToConvert.points).withRounding(
    4,
  )
    .withClosed();
  canvas.add(
    converted.build().element().id("converted-rounded-closed").fill(
      "none",
    )
      .stroke({
        color: "black",
        width: 1,
      }),
  );

  // Bottom-right: angular open triangle
  const open = new PathBuilder([p(55, 95), p(95, 95), p(75, 55)]);
  canvas.add(
    open.build().element().id("linear-open").fill("none").stroke({
      color: "black",
      width: 1,
    }),
  );

  // Lower band: the same zigzag with the same radius, once unconstrained (the
  // corners overshoot and tangle) and once constrained (the radius shrinks to
  // fit between the points)
  const unconstrained = new RoundedPathBuilder(zigzag(125)).withRounding(20);
  canvas.add(
    unconstrained.build().element().id("rounded-unconstrained").fill(
      "none",
    )
      .stroke({
        color: "black",
        width: 1,
      }),
  );

  const constrained = new RoundedPathBuilder(zigzag(155)).withRounding(20)
    .withRoundingConstrained();
  canvas.add(
    constrained.build().element().id("rounded-constrained").fill(
      "none",
    )
      .stroke({
        color: "black",
        width: 1,
      }),
  );

  const svg = drawing.svg();

  await t.assertSnapshot(svg);
});

Deno.test("Drawing renders Hilbert-sorted paths from all PathBuilder variants", async (t) => {
  const drawing = new Drawing().withSize(120, 60);
  const canvas = drawing.build();

  // A scrambled subset of a 4x4 lattice; withSorted() orders the points
  // along the Hilbert curve through their bounding box.
  const scrambled = [
    p(36, 12),
    p(12, 36),
    p(0, 12),
    p(24, 0),
    p(36, 0),
    p(0, 0),
    p(12, 0),
    p(24, 24),
  ];

  // Angular open path through the sorted points
  const linear = new PathBuilder(scrambled).withSorted();
  canvas.add(
    linear.build().element().id("linear-sorted").fill("none").stroke({
      color: "black",
      width: 1,
    }),
  );

  // Rounded closed path through the same sorted points
  const rounded = new RoundedPathBuilder(scrambled).withSorted()
    .withRounding(3)
    .withClosed();
  canvas.add(
    rounded.build().element().id("rounded-sorted").fill("none")
      .stroke({
        color: "black",
        width: 1,
      }),
  );

  // Hobby curve through the same sorted points
  const hobby = new HobbyPathBuilder(scrambled).withSorted();
  canvas.add(
    hobby.build().element().id("hobby-sorted").fill("none").stroke({
      color: "black",
      width: 1,
    }),
  );

  const svg = drawing.svg();

  await t.assertSnapshot(svg);
});

Deno.test("Drawing renders a path from HobbyPathBuilder", async (t) => {
  const drawing = new Drawing().withSize(120, 60);
  const canvas = drawing.build();

  // A hobby curve through a zigzag, closed so the curve wraps smoothly
  // back to its start.
  const hobby = new HobbyPathBuilder(zigzag(40)).withClosed();
  canvas.add(
    hobby.build().element().id("hobby-closed").fill("none").stroke({
      color: "black",
      width: 1,
    }),
  );

  const svg = drawing.svg();

  await t.assertSnapshot(svg);
});
