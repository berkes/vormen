import {
  assert,
  assertAlmostEquals,
  assertEquals,
  assertNotStrictEquals,
  assertStringIncludes,
} from "@std/assert";
import { parse } from "@std/xml";
import { Circle, registerWindow } from "@svgdotjs/svg.js";
import { createSVGWindow } from "svgdom";
import { Drawing, Margin, StandardSize } from "./drawing.ts";
import { CaptionBuilder } from "../metadata/caption.ts";
import { MetadataBuilder } from "../metadata/metadata.ts";
import { SvgFont } from "../typography/svg_font.ts";
import { Point } from "../primitives/point.ts";
import { assertExists } from "@std/assert/exists";

/**
 * svg.js draws into a DOM, which does not exist outside the browser. svgdom
 * provides one, and hands back the SVG element to build into.
 */
function svgElement() {
  const window = createSVGWindow();
  registerWindow(window, window.document);
  return window.document.documentElement;
}

/**
 * Capture the warnings console.warn emits while fn runs.
 */
function captureWarnings(fn: () => void): string[] {
  const warnings: string[] = [];
  const original = console.warn;
  console.warn = (...args: unknown[]) => {
    warnings.push(args.join(" "));
  };
  try {
    fn();
  } finally {
    console.warn = original;
  }
  return warnings;
}

Deno.test("builder chains from the constructor", () => {
  const drawing = new Drawing(svgElement())
    .withStandardSize(StandardSize.A4)
    .withMargin(20)
    .withBackground("#eee");

  assertAlmostEquals(drawing.width, 753.70, 0.01); // 793.70 - 2 * 20
  assertAlmostEquals(drawing.height, 1082.52, 0.01); // 1122.52 - 2 * 20
});

Deno.test("withStandardSize() sets the drawing dimensions in user units", () => {
  const a3 = new Drawing(svgElement()).withStandardSize(StandardSize.A3);
  assertAlmostEquals(a3.outerWidth, 1122.52, 0.01); // 297mm
  assertAlmostEquals(a3.outerHeight, 1587.40, 0.01); // 420mm

  const a4 = new Drawing(svgElement()).withStandardSize(StandardSize.A4);
  assertAlmostEquals(a4.outerWidth, 793.70, 0.01); // 210mm
  assertAlmostEquals(a4.outerHeight, 1122.52, 0.01); // 297mm

  const a5 = new Drawing(svgElement()).withStandardSize(StandardSize.A5);
  assertAlmostEquals(a5.outerWidth, 559.37, 0.01); // 148mm
  assertAlmostEquals(a5.outerHeight, 793.70, 0.01); // 210mm
});

Deno.test("withStandardSize() sets digital sizes in pixels, 1 unit = 1 px", () => {
  const post = new Drawing(svgElement()).withStandardSize(StandardSize.Post);
  assertEquals(post.outerWidth, 1080); // Instagram square post
  assertEquals(post.outerHeight, 1080);

  const story = new Drawing(svgElement()).withStandardSize(StandardSize.Story);
  assertEquals(story.outerWidth, 1080); // Instagram story
  assertEquals(story.outerHeight, 1920);

  const display = new Drawing(svgElement()).withStandardSize(
    StandardSize.Display16x9HD,
  );
  assertEquals(display.outerWidth, 1920); // 16:9 HD
  assertEquals(display.outerHeight, 1080);

  const phone = new Drawing(svgElement()).withStandardSize(
    StandardSize.Phone20x9,
  );
  assertEquals(phone.outerWidth, 1080); // 20:9 phone screen, portrait
  assertEquals(phone.outerHeight, 2400);
});

Deno.test("withSize() sets the drawing dimensions", () => {
  const drawing = new Drawing(svgElement()).withSize(300, 400);

  assertEquals(drawing.width, 300);
  assertEquals(drawing.height, 400);
});

Deno.test("with-methods return a distinct Drawing and leave the original unchanged", () => {
  const base = new Drawing(svgElement());

  const sized = base.withSize(300, 400);
  assertNotStrictEquals(sized, base);
  assertEquals(sized.width, 300);
  assertEquals(base.width, 0);

  const standard = base.withStandardSize(StandardSize.A4);
  assertNotStrictEquals(standard, base);
  assertAlmostEquals(standard.width, 793.70, 0.01);
  assertEquals(base.outerWidth, 0);

  const margined = sized.withMargin(20);
  assertNotStrictEquals(margined, sized);
  assertEquals(margined.width, 260);
  assertEquals(sized.width, 300);

  const withMarginInstance = sized.withMargin(new Margin(10, 20, 30, 40));
  assertNotStrictEquals(withMarginInstance, sized);
  assertEquals(withMarginInstance.width, 260); // 300 - 10 - 30
  assertEquals(sized.margin.isZero(), true);

  const withDefs = sized.withDefs([new Circle().radius(10).id("dot")]);
  assertNotStrictEquals(withDefs, sized);

  const colored = sized.withBackground("#eee");
  assertNotStrictEquals(colored, sized);
});

Deno.test("builder methods do not warn before build()", () => {
  const drawing = new Drawing(svgElement());

  const warnings = captureWarnings(() => {
    drawing.withSize(300, 400).withMargin(20).withBackground("#eee");
  });

  assertEquals(warnings, []);
});

Deno.test("builder methods warn once each after build()", () => {
  const drawing = new Drawing(svgElement()).withSize(300, 400);
  drawing.build();

  const warnings = captureWarnings(() => {
    drawing.withSize(100, 100);
    drawing.withStandardSize(StandardSize.A5);
    drawing.withMargin(20);
    drawing.withBackground("#eee");
    drawing.withDefs([]);
    drawing.withMetadata(new MetadataBuilder().build());
    drawing.withCaption(new CaptionBuilder().build());
  });

  assertEquals(warnings.length, 7);
  assertEquals(warnings[0], warnings[6]); // one generic message
});

Deno.test("build() locks the drawing it was called on, not its copies", () => {
  const drawing = new Drawing(svgElement()).withSize(300, 400);
  const branch = drawing.withMargin(20);

  drawing.build();

  const warnings = captureWarnings(() => {
    branch.withBackground("#eee");
  });
  assertEquals(warnings, []);

  const branchedAfterBuild = drawing.withMargin(40);
  const moreWarnings = captureWarnings(() => {
    branchedAfterBuild.withBackground("#eee");
  });
  assertEquals(moreWarnings, []);
});

Deno.test("withDefs() adds the given elements to a defs on build", () => {
  const circle = new Circle().radius(10).id("dot");

  const drawing = new Drawing(svgElement()).withSize(300, 400).withDefs([
    circle,
  ]);
  drawing.build();

  assertEquals(circle.node.parentNode?.nodeName, "defs");
  assertStringIncludes(drawing.svg(), "<defs");
  assertStringIncludes(drawing.svg(), 'id="dot"');
});

Deno.test("withDefs() replaces the previously set defs", () => {
  const first = new Circle().radius(10).id("first");
  const second = new Circle().radius(20).id("second");

  const drawing = new Drawing(svgElement()).withSize(300, 400).withDefs([
    first,
  ]).withDefs([second]);
  drawing.build();

  assertEquals(second.node.parentNode?.nodeName, "defs");
  assertStringIncludes(drawing.svg(), 'id="second"');
  assert(!drawing.svg().includes('id="first"'));
});

Deno.test("build adds no defs when none are set", () => {
  const drawing = new Drawing(svgElement()).withSize(300, 400);
  drawing.build();

  assert(!drawing.svg().includes("<defs"));
});

Deno.test("withSize() sizes the drawing and its viewBox", () => {
  const group = new Drawing(svgElement()).withSize(300, 400).build();
  const svg = group.root();

  assertEquals(svg.width(), 300);
  assertEquals(svg.height(), 400);
  assertEquals(svg.viewbox().toString(), "0 0 300 400");
});

Deno.test("Margin.toString() returns a labeled log summary", () => {
  const margin = new Margin(10, 20, 30, 40);
  assertEquals(
    margin.toString(),
    "Margin(left: 10, top: 20, right: 30, bottom: 40)",
  );
});

Deno.test("withMargin() accepts a Margin", () => {
  const drawing = new Drawing(svgElement())
    .withSize(300, 400)
    .withMargin(new Margin(10, 20, 30, 40));

  assertEquals(drawing.width, 260); // 300 - 10 - 30
  assertEquals(drawing.height, 340); // 400 - 20 - 40
});

Deno.test("center is the middle of the drawing area inside the margins", () => {
  const drawing = new Drawing(svgElement())
    .withSize(300, 400)
    .withMargin(new Margin(10, 20, 30, 40));

  assertEquals(drawing.center.x, 130); // (300 - 10 - 30) / 2
  assertEquals(drawing.center.y, 170); // (400 - 20 - 40) / 2
});

Deno.test("corners returns the bounding box of the drawing area inside the margins", () => {
  const drawing = new Drawing(svgElement())
    .withSize(300, 400)
    .withMargin(new Margin(10, 20, 30, 40));

  const corners = drawing.corners;
  assertEquals(corners.topLeft, new Point(0, 0));
  assertEquals(corners.topRight, new Point(260, 0)); // 300 - 10 - 30
  assertEquals(corners.bottomLeft, new Point(0, 340)); // 400 - 20 - 40
  assertEquals(corners.bottomRight, new Point(260, 340));
  assertEquals(corners.width, 260);
  assertEquals(corners.height, 340);
  assertEquals(corners.left, 0);
  assertEquals(corners.right, 260);
  assertEquals(corners.top, 0);
  assertEquals(corners.bottom, 340);
});

Deno.test("corners with zero margin covers the full drawing", () => {
  const drawing = new Drawing(svgElement()).withSize(300, 400);

  const corners = drawing.corners;
  assertEquals(corners.topLeft, new Point(0, 0));
  assertEquals(corners.bottomRight, new Point(300, 400));
  assertEquals(corners.width, 300);
  assertEquals(corners.height, 400);
});

Deno.test("withMargin() offsets the margin group by the margin", () => {
  const group = new Drawing(svgElement())
    .withSize(300, 400)
    .withMargin(new Margin(10, 20, 30, 40))
    .build();

  assertStringIncludes(group.svg(), "matrix(1,0,0,1,10,20)");
});

Deno.test("withMargin() clips items outside of the margin", () => {
  const group = new Drawing(svgElement())
    .withSize(300, 400)
    .withMargin(20)
    .build();

  const clipPath = group.root().findOne("#margin_clip");
  assertExists(clipPath);
  const maskRect = clipPath?.findOne("rect");
  assertExists(maskRect);

  // the clip part starts at the 0,0 of the margin_group
  assertEquals(maskRect?.attr("x"), 0);
  assertEquals(maskRect?.attr("y"), 0);
  assertEquals(maskRect?.attr("width"), 260);
  assertEquals(maskRect?.attr("height"), 360);
});

Deno.test("withMargin() does not clip items when margin is zero", () => {
  const group = new Drawing(svgElement())
    .withSize(300, 400)
    .withMargin(Margin.ZERO)
    .build();

  const mask = group.root().findOne("#margin_clip");
  assertEquals(mask, null);
});

Deno.test("withoutMarginClip() does not clip items outside of the margin", () => {
  const group = new Drawing(svgElement())
    .withSize(300, 400)
    .withMargin(20)
    .withoutMarginClip()
    .build();

  const mask = group.root().findOne("#margin_clip");
  assertEquals(mask, null);
});

Deno.test("withMarginClip() undoes a previous withoutMarginClip()", () => {
  const group = new Drawing(svgElement())
    .withSize(300, 400)
    .withMargin(20)
    .withoutMarginClip()
    .withMarginClip()
    .build();

  const mask = group.root().findOne("#margin_clip");
  assertExists(mask);
});

Deno.test("withBackground() adds a background covering the whole page", () => {
  const group = new Drawing(svgElement())
    .withSize(300, 400)
    .withMargin(20)
    .withBackground("#eee")
    .build();

  const background = group.root().findOne("#background")?.svg() ?? "";
  assertStringIncludes(background, 'width="300"');
  assertStringIncludes(background, 'height="400"');
  assertStringIncludes(background, 'fill="#eeeeee"');
});

Deno.test("build() adds no background by default", () => {
  const group = new Drawing(svgElement()).withSize(300, 400).build();

  assertEquals(group.root().findOne("#background"), null);
});

Deno.test("withoutBackground() undoes a previous withBackground()", () => {
  const group = new Drawing(svgElement())
    .withSize(300, 400)
    .withBackground("#eee")
    .withoutBackground()
    .build();

  assertEquals(group.root().findOne("#background"), null);
});

Deno.test("withBackground() keeps the background when chaining other builders", () => {
  const group = new Drawing(svgElement())
    .withBackground("#eee")
    .withSize(300, 400)
    .withMargin(20)
    .build();

  const background = group.root().findOne("#background");
  assertExists(background);
  assertStringIncludes(background.svg(), 'fill="#eeeeee"');
});

Deno.test("withBackground() draws the background behind the margin group", () => {
  const drawing = new Drawing(svgElement())
    .withSize(300, 400)
    .withBackground("#eee");
  drawing.build();

  const svg = drawing.svg();
  assert(
    svg.indexOf('id="background"') < svg.indexOf('id="margin_group"'),
    svg,
  );
});

Deno.test("build renders shapes added to the group", () => {
  const group = new Drawing(svgElement()).withSize(300, 400).build();

  group.rect(10, 20).move(5, 5);

  assertStringIncludes(group.root().svg(), '<rect width="10" height="20"');
});

Deno.test("build returns the margin group", () => {
  const group = new Drawing(svgElement()).withSize(300, 400).build();

  assertEquals(group.node.nodeName, "g");
  assertEquals(group.id(), "margin_group");
});

Deno.test("build draws into the given element", () => {
  const element = svgElement();

  const group = new Drawing(element).withSize(300, 400).build();

  assertEquals(group.root().node, element);
});

Deno.test("svg() renders the full SVG", () => {
  const drawing = new Drawing(svgElement()).withSize(300, 400);
  const _group = drawing.build();

  const doc = parse(drawing.svg());
  assertEquals(doc.root.name.local, "svg");
});

Deno.test("svg() uses the outer sizes", () => {
  const drawing = new Drawing(svgElement()).withSize(300, 400).withMargin(10);
  const _group = drawing.build();

  const doc = parse(drawing.svg());
  assertEquals(doc.root.attributes["width"], "300");
  assertEquals(doc.root.attributes["height"], "400");
});

Deno.test("element is created if not passed in", () => {
  const group = new Drawing().withSize(300, 400).build();

  assertEquals(group.root().node.nodeName, "svg");
});

function testMetadata() {
  return new MetadataBuilder()
    .title("Sunset Study")
    .description("A generative sunset")
    .author("Ada Lovelace")
    .copyright("Copyright 2026 Ada Lovelace")
    .date(new Date("2026-11-04T10:00:00.000Z"))
    .url("https://example.com/sunset")
    .license("https://creativecommons.org/licenses/by/4.0/")
    .keywords(["generative", "sunset"])
    .settings({ seed: "abc", iterations: 8 })
    .build();
}

Deno.test("withMetadata() and withCaption() return a distinct Drawing and leave the original unchanged", () => {
  const base = new Drawing(svgElement()).withSize(300, 400);
  const metadata = testMetadata();
  const caption = new CaptionBuilder().build();

  const withMetadata = base.withMetadata(metadata);
  assertNotStrictEquals(withMetadata, base);
  assertEquals(withMetadata.metadata, metadata);
  assertEquals(base.metadata, null);

  const withCaption = withMetadata.withCaption(caption);
  assertNotStrictEquals(withCaption, withMetadata);
  assertEquals(withCaption.caption, caption);
  assertEquals(withMetadata.caption, null);
});

Deno.test("build() serializes the metadata into the SVG without altering the drawing geometry", async (t) => {
  const drawing = new Drawing(svgElement())
    .withSize(300, 400)
    .withMetadata(testMetadata());
  const group = drawing.build();
  group.rect(10, 20).move(5, 5);

  await t.assertSnapshot(drawing.svg());
});

Deno.test("build() adds no metadata elements when no metadata is set", () => {
  const drawing = new Drawing(svgElement()).withSize(300, 400);
  drawing.build();

  const out = drawing.svg();
  assert(!out.includes("<title>"), out);
  assert(!out.includes("<desc>"), out);
  assert(!out.includes("<metadata>"), out);
  assert(!out.includes("metadata_caption"), out);
});

Deno.test("build() renders the caption in the margin", async (t) => {
  const drawing = new Drawing(svgElement())
    .withSize(300, 400)
    .withMargin(20)
    .withMetadata(testMetadata())
    .withCaption(new CaptionBuilder().build());
  drawing.build();

  // lineHeight 20 (EMSTech ratio 2 at fontSize 10) fits in the 20 margin: no expansion.
  await t.assertSnapshot(drawing.svg());
});

Deno.test("build() renders no caption when the template resolves to empty text", async (t) => {
  const drawing = new Drawing(svgElement())
    .withSize(300, 400)
    .withCaption(new CaptionBuilder().template("{title}").build());
  drawing.build();

  const out = drawing.svg();
  assert(!out.includes("metadata_caption"), out);
  await t.assertSnapshot(out);
});

Deno.test("build() renders the caption from the metadata settings", () => {
  const drawing = new Drawing(svgElement())
    .withSize(300, 400)
    .withMargin(20)
    .withMetadata(new MetadataBuilder().settings({ seed: "xyz-123" }).build())
    .withCaption(new CaptionBuilder().template("seed: {seed}").build());
  drawing.build();

  // The caption is plottable: its content appears as per-glyph path data in
  // the caption group, not as a text element.
  const placed = SvgFont.named("EMSTech").place(
    "seed: xyz-123",
    10,
  );
  const out = drawing.svg();
  for (const glyph of placed.glyphs) {
    assertStringIncludes(out, `d="${glyph.d}"`);
  }
  assert(!out.includes("<text"), out);
});
