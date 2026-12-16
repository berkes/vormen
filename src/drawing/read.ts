import { Svg } from "@svgdotjs/svg.js";

/**
 * Reads an SVG file and returns its root <svg> element as an svg.js Svg.
 * @param path The path to the SVG file.
 * @returns The root <svg> element of the file.
 */
export function readSvg(path: string): Svg {
  const text = Deno.readTextFileSync(path);
  const svg = new Svg().svg(text).findOne("svg") as Svg;
  return svg;
}
