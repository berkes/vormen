import { assert, assertEquals, assertNotStrictEquals } from "@std/assert";
import { parse } from "@std/xml";
import { registerWindow } from "@svgdotjs/svg.js";
import { createSVGWindow } from "svgdom";
import { Point } from "../primitives/point.ts";
import { HobbyPathBuilder } from "./hobby_path_builder.ts";
import { Path, type PathArray, PathBuilder } from "./path_builder.ts";
import { RoundedPathBuilder } from "./rounded_path_builder.ts";

const p = (x: number, y: number) => new Point(x, y);

Deno.test("Path exposes segments, path data, and fresh native elements", () => {
  const window = createSVGWindow();
  registerWindow(window, window.document);
  const segments: PathArray = [
    ["M", 0, 0],
    ["L", 10, 0],
    ["L", 10, 10],
    ["Z"],
  ];
  const path = new Path(segments);
  const element = path.element();
  const doc = parse(element.svg());

  assertEquals(path.array(), segments);
  assertEquals(path.toString(), "M0 0L10 0L10 10Z");
  assertEquals(doc.root.name.local, "path");
  assertEquals(doc.root.attributes["d"], path.toString());
  assertNotStrictEquals(path.element(), element);
  assertEquals(path.svg(), element.svg());
});

Deno.test("all path builders return a Path with their built segments", () => {
  const points = [p(0, 0), p(10, 0), p(10, 10)];
  const builders: PathBuilder[] = [
    new PathBuilder(points),
    new RoundedPathBuilder(points).withRounding(2),
    new HobbyPathBuilder(points),
  ];

  for (const builder of builders) {
    const path: Path = builder.build();
    assert(path instanceof Path);
    assertEquals(path.array(), builder.array());
  }
});
