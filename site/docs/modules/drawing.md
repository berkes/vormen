---
sidebar_position: 2
title: Drawing
---

The basis of SVG creation. Contains the Drawing class for building SVG artwork
with standard sizes, margins, and backgrounds. This is a simplified API that
wraps svg.js to create drawings with standard size presets (A3, A4, A5,
Postcard), margin support, and background color support.

Next to the physical paper sizes, `StandardSize` also has digital sizes for
screens and social media. Digital sizes are defined in pixels with a
pixel/unit of 1, so one user unit is exactly one pixel:

- `StandardSize.Post`: 1080 x 1080, a square Instagram post
- `StandardSize.Story`: 1080 x 1920, an Instagram story
- `StandardSize.Display16x9HD`: 1920 x 1080, a 16:9 HD display
- `StandardSize.Phone20x9`: 1080 x 2400, a 20:9 phone screen (portrait)

Definition elements (e.g. gradients or reusable shapes) are set with
`withDefs(elements)`, where each element is an svg.js `Element`. They are placed
in the `<defs>` of the SVG when the drawing is built. Calling `withDefs()` again
replaces the previously set elements.

Metadata is attached with `withMetadata(metadata)`, where the metadata is built
with `MetadataBuilder` (see the [Metadata module](/modules/metadata)). On
`build()`, the metadata is serialized into the SVG as `<title>` and `<desc>` child
elements of the root and a `<metadata>` element with an RDF/XML block (Dublin
Core / Creative Commons, the same shape Inkscape writes and reads), plus the
generator settings as JSON in the `vormen:` namespace. Serializing the metadata
does not alter the drawing geometry.

A printable metadata caption is attached with `withCaption(caption)` (see the
[Metadata module](/modules/metadata)). On `build()` it is rendered as plottable
pen-stroke paths in the margin at the caption's position (bottom-right by
default), so a pen plotter can draw it. If the margin on that side is too small,
the viewBox is expanded so the caption never covers the artwork.

All `with*()` methods return a new `Drawing` and leave the drawing they were
called on unchanged, so one base drawing can be branched into several
variations. The copies share the underlying SVG document.

Calling `build()` locks the drawing it is called on. Builder methods called on a
locked drawing log a warning to the console: they return a new, unlocked
`Drawing`, but cannot change what the earlier `build()` produced.

## Output representations

Renderable things use distinct method names for distinct output representations.
Not every thing implements every representation:

- `element()` returns a fresh svg.js element tree for manipulation and insertion.
- `svg()` returns actual artwork or plotter output as a string.
- `debug()` returns a debug-only SVG fragment as a string, intended for a debug
  group or layer rather than plottable artwork.
- `toString()` returns a concise log summary in `Thing(attr: value, ...)` form.
  Each class hardcodes important public or publicly derived attributes in a
  stable order; private attributes are excluded.

These methods are not aliases. In particular, `debug()` returns an SVG fragment,
whereas `toString()` returns plain text. Canonical domain data gets a specific
accessor: `Path.pathData()` returns SVG path data, while `Path.toString()`
returns `Path(points: 3, closed: true)`. `element()` and delegating `svg()`
methods use svg.js's initialized DOM window; constructing a `Drawing` initializes
it for you.

## Example

Dedicated example: [Drawing cookbook page](/cookbook/drawing)
(download + source there). Rendered output:

```vorm name="modules-drawing-demo"
import { Drawing, StandardSize, Vormen } from "@berkes/vormen";

function draw(): string {
  const drawing = new Drawing()
    .withStandardSize(StandardSize.A5)
    .withMargin(15)
    .withBackground("#f5f0e6");
  drawing.build().circle(40).fill("#c0392b").cx(100).cy(100);
  return drawing.svg();
}

Vormen(draw, {});
```
