---
sidebar_position: 1
title: Vormen
---

Main execution module for running drawings. Contains the Vormen function,
render, and serve.

We assume `deno run drawing.ts` where `drawing.ts` uses `Vormen`.

- `deno run drawing.ts serve` will open a web app with the rendered drawing and
  a GUI with tools to play with it. Additionally, any settings will create a
  widget next to the drawing which we can adjust settings and have the drawing
  re-rendered with the changes.
- `deno run drawing.ts render` will render the svg to a file. The output path
  comes from the reserved `filename` setting, a template that defaults to
  `saves/${drawingname}-${timestamp}.svg`. Set it to a fixed path for a stable
  file, or use placeholders: `--settings.filename='saves/${drawingname}-${settings.seed}.svg'`.
  Available placeholders are `drawingname`, `timestamp`, and every setting as
  `settings.<name>`; an unknown placeholder is an error. The value `-` writes
  to stdout: `--settings.filename=-`. If the resolved path already exists, it
  is first preserved as a timestamped backup (`file-2026-01-01-00-00-00.svg`)
  unless `--settings.backup=false`. Writes are atomic (temp file + rename over
  the target), so an auto-reloading image viewer never sees a half-written SVG
  and keeps watching the stable path — ideal with
  `deno run -A --watch drawing.ts render --settings.filename=saves/drawing.svg`.
  Additionally, any settings can be overridden with
  `--settings.theSettingName=bar` to render with that setting instead of the
  default from the drawing.

Drawings receive their settings as a `SettingsData` record
(`Record<string, string | number | boolean>`), so the Vormen and Drawing modules
work without the Settings class. A drawing that wants typed settings parses the
record inside its draw function, e.g. with
`Settings.parse(schema, rawSettings)` (see [Settings](/modules/settings)).

In future, we should be able to use `node drawing.js`, `npx`, `node run`, `yarn`
or any runtime that can execute a javascript (or typescript) file.

## Example

Dedicated example: [Vormen runner cookbook page](/cookbook/runner)
(download + source there). Rendered output:

```vorm name="modules-vormen-demo"
import { Drawing, Vormen } from "@berkes/vormen";

function draw(): string {
  const drawing = new Drawing().withSize(120, 120).withBackground("#fff");
  drawing.build().rect(60, 60).fill("#5b4b8a").move(30, 30);
  return drawing.svg();
}

Vormen(draw, {});
```
