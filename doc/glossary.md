# Vormen Domain Glossary

This document defines the domain-specific terminology used throughout the Vormen
library.

Backup
: In render mode, when the resolved output path already exists, the existing
  file is preserved as a timestamped backup (`name-YYYY-MM-DD-HH-MM-SS.svg`,
  with a `-2`, `-3`, ... counter on collision) — by hard link where supported,
  otherwise by atomic copy — before the new SVG replaces the target in place
  (temp file + rename). The target path is never renamed away, so
  move-tracking image viewers keep watching it. Controlled by the reserved
  `backup` setting (default true). See Filename template.

Caption
: Printable metadata rendered as plottable text (pen-stroke paths from a
  bundled stroke font) in the margin of a drawing. Set on a Drawing with
  `withCaption(caption)`, built with `CaptionBuilder`. The caption template
  resolves `{placeholders}` against the drawing's Metadata (e.g. `{title}`,
  `{author}`) and each generator setting (e.g. `{seed}`).

Cell
: A single cell in a grid, providing position and dimension information.

Color
: Color manipulation and color sources. Colors from a Palette are exposed as
  `#RRGGBB` strings; see Palette and Scheme. Full color manipulation utilities
  (HSL/RGB/OKLCH conversions, `lighten(10)`, ...) are future work.

Drawing
: The basis of SVG creation. Contains the Drawing class for building SVG
artwork with standard sizes, margins, and backgrounds.

  A Drawing is _locked_ by calling build(). Builder methods called on a locked
Drawing warn in the console and return a new, unlocked Drawing; they cannot
change what the earlier build() produced.

Filename template
: The reserved `filename` setting that decides the render-mode output path.
  Defaults to `saves/${drawingname}-${timestamp}.svg`; the value `-` writes to
  stdout. `${...}` placeholders are interpolated from a fixed allowlist only —
  `drawingname` (the drawing script's basename), `timestamp`, and each setting
  as `settings.<name>` — and are never evaluated as code; an unknown
  placeholder throws. Writes are atomic (temp file + rename). See
  [ADR-0009](adr/ADR-0009-Output-Filenames.md).

Grid
: A grid system for organizing cells in a drawing. Contains Grid and Cell
classes.

Line
: A straight segment between two Points, with a derived length. `element()`
  returns a fresh native svg.js `<line>` with configurable color and stroke
  width; `svg()` serializes it to a string. Add it with
  `canvas.add(line.element())`.

Math
: Calculation utilities, randomness, and noise generation. Contains
constrain, Random, Noise, and Stringifiable.

Metadata
: Machine-readable metadata embedded in an SVG drawing: title, description,
  author/creator, copyright/rights, date, URL/source, license, keywords and
  the generator settings. Contains the Metadata and MetadataBuilder classes.
  Set on a Drawing with `withMetadata(metadata)`; serialized on build() as
  `<title>`, `<desc>` and a `<metadata>` element with RDF/XML (Dublin Core /
  Creative Commons) plus the generator settings as JSON in the `vormen:`
  namespace.

Output representation
: A view or serialization of a thing for a specific purpose. `element()`
  returns a fresh svg.js element tree; `svg()` returns artwork or plotter output
  as a string; `debug()` returns a debug-only SVG fragment as a string; and
  `toString()` returns a concise `Thing(attr: value, ...)` log summary. Each
  class hardcodes important public or publicly derived attributes; private
  attributes are excluded. Canonical domain data uses a specific accessor, such
  as `Path.pathData()`. Not every thing implements every representation. See
  [design philosophy](design-philosophy.md).

Path
: A built SVG path, produced by PathBuilder (angular paths with straight
  lines), RoundedPathBuilder (paths with rounded corners) and HobbyPathBuilder
  (smooth Hobby curves as cubic bezier segments). `points` exposes the source
  points and `closed` is derived from the segments. `array()` exposes those
  segments, `pathData()` returns SVG path data, and `toString()` returns a
  `Path(points: N, closed: boolean)` log summary. `element()` returns a fresh
  svg.js path for manipulation and insertion, and `svg()` serializes that
  element to a string.

PathArray
: An SVG path in multi-dimensional array form: a list of path segments, each
  a command letter followed by its numbers, e.g. `[["M", 0, 0], ["L", 10, 10],
  ["Z"]]`. Produced by `Path.array()`. Compatible with svg.js's
  `PathArrayAlias` and with path-intersection's `PathComponent`, so it can be
  passed to both without casts. See also Path.

Palette
: An ordered set of colors, optionally with per-color names, stored as a
  `.gpl` (GIMP Palette) file in the user-managed `./palettes/` directory of the
  drawing project. A palette is a re-usable artifact and carries no semantics.
  It is identified by its `Name:` header, or by the file basename for
  old-format files without a `Name:` line. Contains the Palette class and the
  loadPalette function; the `.gpl` parser is an internal implementation
  detail. See also Scheme.

Point
: A position in 2D space with x and y coordinates, with vector calculation
  methods. `element()` returns a fresh svg.js zero-length `<path class="dot">`
  with a round stroke cap for display and plotting; `svg()` serializes it to a
  string. Converters can select `.dot` and emit pen down followed by pen up
  without XY travel. Stroke width controls the visible dot diameter, not the
  path geometry. `debug()` returns a separate debug-only group, red by default,
  with optional `coordinates: "xy"` text; it never uses the plottable `.dot`
  class.

Primitives
: Geometric primitives for vector mathematics. Contains Point, Line, and Vector.

RasterImage
: Image manipulation and display.

Scheme
: A palette plus a mapping of user-chosen role names (`bg`, `main`, `accent`,
  ...) to colors of that palette, by color name or by index. Created in
  drawing code with `new Scheme(palette, roles)`, used there via
  `scheme.get("bg")`, never stored. Colors are `#RRGGBB` strings. See also
  Palette.

Settings
: Configuration management for drawings. Contains the Settings class
for managing drawing parameters. Settings are declared as a Schema: a plain
object whose values define each setting's canonical type (string, number or
boolean) and default. Drawings receive settings as a SettingsData record
(Record<string, string | number | boolean>) and can parse them with Settings;
the Settings class is optional.

Shapes
: Pre-built geometric shapes.

Standard size
: A named preset drawing size, a member of the StandardSize enum, e.g.
`StandardSize.A4`. Physical paper sizes and digital sizes (hd, 4k, instagram
etc.) are all standard sizes, defined in one map in the Drawing module and
selected with `withStandardSize`. Use "standard size", not "paper size", when a
size may be non-physical.

Stroke font
: A single-line vector font whose glyphs are pen strokes (move, draw, lift),
  so text rendered with it is plottable on a pen plotter. Vormen loads SVG 1.1
  fonts (SvgFont) — the format Inkscape and Hershey Text use — with per-glyph
  `horiz-adv-x` and optional `<hkern>` kerning pairs. The bundled fonts are
  real `.svg` files in `src/typography/fonts/` (listed by
  `SvgFont.bundledNames()`), and users can load their own `.svg` files with
  `SvgFont.fromFile()`/`fromData()`. See also Text.

Text
: A plottable text element: a single-line string rendered as pen-stroke paths
  with a stroke font, the Vormen-wide equivalent of svg.js `text()`. Built
  with `TextBuilder`. `element()` returns a fresh svg.js group, added with
  `canvas.add(text.element())`; `svg()` serializes it to a string. Position
  follows SVG text semantics: `x` is the left edge, `y` is the baseline, `size`
  is the cap height. Rendered as one
  stroked, unfilled `<path>` per glyph inside a `<g>`; pen-up travel is an `M`
  move or a separate element.

Typography
: Plottable text rendering with SVG stroke fonts. Contains the Text and
  TextBuilder classes and the SvgFont class. The bundled fonts are the `.svg`
  files in `src/typography/fonts/`; the library reads them at runtime (lazily,
  on first use) relative to the module, which requires read permission under
  Deno. Nothing is embedded in the code.

Vormen
: Main execution module for running drawings. Contains the Vormen
function, render, and serve.

Webapp
: The browser UI served in serve mode: the rendered drawing plus the tools
around it, such as the settings form and download. Called "webapp", not "SPA"
or "app". Its sources live in `src/webapp/` and are bundled into assets that
the serve runner embeds (see
[ADR-0005](adr/ADR-0005-Serve-Webapp-Architecture.md)).
