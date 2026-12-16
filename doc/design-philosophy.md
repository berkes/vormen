# Design Philosophy: One Way to Do Things

Vormen's public API follows a small set of rules. They exist so that a drawing
script reads the same no matter who wrote it, and so that the API stays small.
Until release 1.0.0 we do not keep backwards compatibility: when a rule changes,
the old form is removed, not deprecated.

## The rules

1. **One way to do things.** If an API can be used in two ways, one of them
   goes. This applies to access paths (`settings.get("seed")` vs
   `settings.seed`), aliases (`SettingsType` vs `SettingValue`), CLI flags
   (`--settings.x`, `--setting.x`, `--s.x`), and duplicate conversions
   (`toObject()` vs `asRecord()`).
2. **Builder methods are named after the attribute they set**: `foo("bar")`, not
   `withFoo("bar")` or `setFoo("bar")`.
3. **Boolean options are no-argument toggles**, in semantic pairs when both
   directions are meaningful: `squareCells()` / `rectangularCells()`,
   `background("white")` / `noBackground()`. A bare boolean parameter like
   `closed(true)` is not used.
4. **Arguments are positional.** Options objects (`point({x, y, w, h})`,
   `toSvg({innerSpace: true})`) are only used when the argument is genuinely
   optional; otherwise the parameters are plain positional arguments.
5. **One access style per concept.** A value is read either as a property
   (`vector.length`) or through a method (`scheme.get("bg")`), not both.
6. **Builders are mutable and fluent**: each method mutates the builder and
   returns `this`, the ecosystem-standard fluent interface. (Under discussion:
   the current copy-on-write builders in `Drawing`, `Grid` and the path
   builders.)

## Known violations (tracked as issues)

These are the places where the current code breaks the rules above. Each is
tracked in a GitHub issue; fix them there, not ad hoc:

- [#82](https://github.com/berkes/vormen/issues/82) — boolean flag styles
  (rule 3)
- [#81](https://github.com/berkes/vormen/issues/81) — `withFoo()` builder prefix
  (rule 2)
- [#83](https://github.com/berkes/vormen/issues/83) — copy-on-write vs mutable
  builders (rule 6)
- [#84](https://github.com/berkes/vormen/issues/84) — duplicate ways to use the
  API: `Settings.get()` vs `settings.seed`, `toObject()` vs `asRecord()`, CLI
  flag prefixes (rules 1, 5)

- `Settings.parse()` instances allow both `settings.get("seed")` and
  `settings.seed` (rule 1, 5); `toObject()` duplicates `asRecord()`;
  `SettingsType` duplicates `SettingValue`.
- The CLI accepts `--settings.foo`, `--setting.foo` and `--s.foo` (rule 1); the
  `backup` setting accepts a boolean or the string `"false"` (rule 1).
- `Random.point()` takes a bounding-box object instead of positional
  `x, y,
  width, height` (rule 4).
- Builder methods use the `withFoo()` prefix on `Drawing`, `Grid`, `Margin` and
  the path builders, instead of the attribute name (rule 2).
- Boolean flags are inconsistent: `withClosed(closed: boolean)` and
  `withRoundingConstrained(constrained: boolean)` take a boolean argument,
  `withSquareCells()` is a bare toggle, `withMargin()` vs `withSoftMargin()` are
  two methods, and the background flag is derived from the color string (rule
  3).
- `Drawing`, `Grid` and the path builders are immutable copy-on-write builders
  while `MetadataBuilder`, `CaptionBuilder` and `TextBuilder` are mutable (rule
  6).
