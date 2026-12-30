/**
 * Vormen - A bag of tools, modules and scripts for creating generative art with SVG.
 *
 * This is the main entry point for the library. It re-exports all public API from
 * the various domain modules.
 */

// Drawing domain
export {
  Drawing,
  type Element,
  Margin,
  StandardSize,
} from "./drawing/drawing.ts";
export { readSvg } from "./drawing/read.ts";

// Metadata domain
export {
  Caption,
  CaptionBuilder,
  CaptionPosition,
} from "./metadata/caption.ts";
export { Metadata, MetadataBuilder } from "./metadata/metadata.ts";

// Typography domain
export { SvgFont } from "./typography/svg_font.ts";
export type { PlacedGlyph } from "./typography/svg_font.ts";
export { Text, TextBuilder } from "./typography/text.ts";

// Settings domain
export {
  Settings,
  type SettingsData,
  type SettingValue,
} from "./settings/settings.ts";

// Math domain
export { almostEqual, constrain, map } from "./math/math.ts";
export { Random } from "./math/random.ts";
export { Noise } from "./math/noise.ts";
export { hilbertSort } from "./math/hilbert_sort.ts";

// Primitives domain
export { Direction } from "./primitives/direction.ts";
export { Vector } from "./primitives/vector.ts";
export { Point } from "./primitives/point.ts";
export { Line } from "./primitives/line.ts";

// Path domain
export {
  Path,
  type PathArray,
  PathBuilder,
  type PathSegment,
} from "./path/path_builder.ts";
export { RoundedPathBuilder } from "./path/rounded_path_builder.ts";
export { HobbyPathBuilder } from "./path/hobby_path_builder.ts";

// Grid domain
export { Cell, Grid } from "./grid/grid.ts";

// Palette domain
export { Palette, type PaletteColor } from "./palette/palette.ts";
export { Scheme } from "./palette/scheme.ts";
export { loadPalette } from "./palette/library.ts";

// Vormen domain (main entry point)
export { Vormen } from "./vormen/vormen.ts";
export type { VormenSettings } from "./vormen/vormen.ts";
export type { DrawFunction } from "./vormen/types.ts";
