/**
 * Integration test for the digital standard sizes: Post, Story,
 * Display16x9HD and Phone20x9. Digital sizes are defined in pixels, with a
 * pixel/unit of 1, so the built SVG carries the exact pixel dimensions in its
 * width, height and viewBox.
 */
import { assertEquals, assertStringIncludes } from "@std/assert";
import { Drawing, StandardSize } from "@berkes/vormen";

Deno.test("Digital standard sizes build an SVG with exact pixel dimensions", () => {
  const cases: [StandardSize, number, number][] = [
    [StandardSize.Post, 1080, 1080], // Instagram square post
    [StandardSize.Story, 1080, 1920], // Instagram story
    [StandardSize.Display16x9HD, 1920, 1080], // 16:9 HD display
    [StandardSize.Phone20x9, 1080, 2400], // 20:9 phone screen, portrait
  ];

  for (const [size, width, height] of cases) {
    const drawing = new Drawing().withStandardSize(size);
    assertEquals(drawing.outerWidth, width);
    assertEquals(drawing.outerHeight, height);

    drawing.build();
    const svg = drawing.svg();
    assertStringIncludes(svg, `width="${width}"`);
    assertStringIncludes(svg, `height="${height}"`);
    assertStringIncludes(svg, `viewBox="0 0 ${width} ${height}"`);
  }
});
