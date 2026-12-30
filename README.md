<img src="doc/logo.svg" height="300" width="300" alt="logo">

# Vormen

_Vormen_ is a bag of tools, modules and scripts for creating generative art in
SVG using Javascript

[![TEST](https://github.com/berkes/vormen/actions/workflows/ci.yml/badge.svg)](https://github.com/berkes/vormen/actions/workflows/ci.yml)
[![Docs](https://github.com/berkes/vormen/actions/workflows/docs.yml/badge.svg)](https://berkes.github.com/vormen/)
[![NPM Version](https://img.shields.io/npm/v/%40berkes%2Fvormen)](https://www.npmjs.com/package/@berkes/vormen)
[![MistralAI](https://img.shields.io/badge/mistralai-%23FA520F.svg?logo=mistralai&logoColor=white)](https://mistral.ai/)

---

A drawing is a program: a `draw` function that takes settings and returns an SVG
string, handed to the runner as the last line. This is the code that generates
the image below ([examples/cubic-disarray.ts](examples/cubic-disarray.ts)):

```Javascript
import {
  Drawing,
  Grid,
  Noise,
  Settings,
  StandardSize,
  Vormen,
} from "@berkes/vormen";

const defaults = {
  rotationStrength: 35,
};

const draw = (rawSettings) => {
  const settings = Settings.parse(defaults, rawSettings);
  // Create a drawing with a4 size, equal margins on all sides and a white background.
  const drawing = new Drawing().withStandardSize(StandardSize.A4).withMargin(20)
    .withBackgroundColor("white");
  // From this drawing, we extract the area that we can draw on.
  const canvas = drawing.build();

  // Another utility is a grid. This allows us to put stuff in a grid.
  // Here we creat a 8x9 grid, each cell is padded 4 units and cells are square.
  const grid = new Grid().withRows(9).withCols(8).withPadding(4)
    .withSquareCells();

  // Another utility is a seedable noise generator. Simplex noise.
  const noise = new Noise("seeeed");

  // The grit in action: loop over all cells
  grid.cells().forEach((cell) => {
    // And finally we use the svg.js API to create some rectangles
    let square = canvas
      .rect(cell.width, cell.height) // Use the grid to find the sizes of the squares
      .fill("none")
      .stroke({ width: 1, color: "black" })
      .move(cell.x, cell.y) // Use the grid to position the square
      .rotate(
        // Use the noise to randomly rotate this square
        // Apply a setting that controls how much the cells will be rotated
        noise.get(cell.x, cell.y) * (cell.row * settings.rotationStrength),
      );
  });

  return drawing.svg();
};

Vormen(draw, defaults);
```

![readme-example](doc/readme-example.svg)

## Quickstart

```bash
deno init my-drawing && deno add jsr:@berkes/vormen
```

Render a drawing to a file (the `filename` setting is a template;
`saves/${drawingname}-${timestamp}.svg` by default, `-` for stdout, and an
existing file is backed up to a timestamped name unless `backup=false`):

```bash
deno run drawing.ts render --settings.filename=saves/drawing.svg
```

## SVG output conventions

- `svg()` returns actual artwork or plotter output as a string.
- `element()` returns a fresh svg.js element tree for manipulation and
  insertion.
- `debug()` returns debug-only SVG as a string.

`element()` and delegating `svg()` methods use svg.js's initialized DOM window;
constructing a `Drawing` initializes it for you.

`Point.element()` returns a fresh svg.js zero-length `<path class="dot">` with a
round stroke cap; `Point.svg()` serializes it to a string. Add the element to a
drawing with `canvas.add(point.element())`. SVG-to-G-code converters can select
`.dot` and emit pen down followed by pen up without XY travel; the stroke width
controls only the visible dot diameter.

```ts
canvas.add(new Point(10, 20).element({ color: "#c0392b", strokeWidth: 2 }));
```

`Point.debug()` returns a separate debug-only group, red by default. Use
`coordinates: "xy"` to add a coordinate label; debug groups never use the
plottable `.dot` class.

```ts
canvas.svg(new Point(10, 20).debug({ coordinates: "xy" }));
```

## Documentation

The full documentation lives on the docs site:
**<https://berkes.github.io/vormen/>**

- [Quickstart](https://berkes.github.io/vormen/quickstart)
- [Pick and choose](https://berkes.github.io/vormen/pick-and-choose)
- [Examples](https://berkes.github.io/vormen/examples)
- [Module reference](https://berkes.github.io/vormen/modules/vormen)
- [Development](https://berkes.github.io/vormen/development) and
  [Releasing](https://berkes.github.io/vormen/releasing)

The example drawings live on the docs site's
[Gallery](https://berkes.github.io/vormen/examples) — each with its code and
rendered SVG.

## Development

The project uses Deno with `just` as the entry point: `just install`, then
`just check-all` to run all checks. See the
[development docs](https://berkes.github.io/vormen/development).

The public API follows the [design philosophy](doc/design-philosophy.md).

## Releases

Releases are built by CI: `just version patch|minor|major` on a clean `main`,
then `just version-push`. Pushing a `v*` tag triggers the release. See the
[releasing docs](https://berkes.github.io/vormen/releasing).
