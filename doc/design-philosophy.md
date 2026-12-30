# Design Philosophy

Vormen's public API follows a small set of rules. They exist so that a drawing
script reads the same no matter who wrote it, and so that the API stays small.
Until release 1.0.0 we do not keep backwards compatibility: when a rule changes,
the old form is removed, not deprecated.

## The rules

- **One way to do things.** If an API can be used in two ways, one of them goes:
  one access path, one alias, one flag spelling, one conversion method.
- **SVG output methods have distinct purposes.** `svg()` returns actual artwork
  or plotter output as a string; `element()` returns a fresh svg.js element tree
  for manipulation and insertion; `debug()` returns debug-only SVG as a string.
- **Builder methods are named after the attribute they set**: `foo("bar")`, not
  `withFoo("bar")` or `setFoo("bar")`.
- **Boolean options are no-argument toggles**, in semantic pairs when both
  directions are meaningful:

  ```ts
  grid.squareCells(); // cells are square
  grid.rectangularCells(); // cells follow the given size
  ```

  A bare boolean parameter like `closed(true)` is not used.
- **Arguments are positional.** Options objects are only used when the argument
  is genuinely optional; otherwise the parameters are plain positional
  arguments.
- **One access style per concept.** A value is read either as a property or
  through a method, not both.
- **Builders are mutable and fluent**: each method mutates the builder and
  returns `this`, and `build()` returns the thing being built.
- **Complex objects come in pairs**: a `Thing` and a `ThingBuilder`, discovered
  through `Thing.builder()`. Simple value objects (Point, Line, Margin) and
  services (Random, Noise) take all attributes in their constructor; the
  constructor is the builder.
