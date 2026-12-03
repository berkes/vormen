# ADR-0008: Docs guide structure — proposed table of contents modeled on the OPENRNDR guide

|           |                     |
| --------- | ------------------- |
| Status    | proposed            |
| Date      | 2026-11-18          |
| Deciders  | @berkes             |
| Consulted | Vormen agent        |
| Informed  | Vormen contributors |

## Context and Problem Statement

The docs site (ADR-0007) is currently organized by content type (gallery /
cookbook / modules / contributing), and PR #40 made the navigation literally
persona-based ("Make art with code" for designers, "Developer reference" for
developers). That is too literal: the two personas — a web/UI designer making
art with code, and a seasoned developer looking for tools to make visuals
through code — should be a **writing lens** (tone, examples, wording), never the
navigation structure.

Instead we model the docs on the OPENRNDR guide (<https://guide.openrndr.org/>):
a "What is X?" landing page with one simple program rendered inline, then a
short ToC (Requirements → Set up your first program → Next steps), then chapters
on the language / output format / tools, the building blocks, task recipes
("Making drawings"), running the program, and closing chapters.

## Decision

Adopt the proposed table of contents below for the docs site. Each section is
tracked by a GitHub issue that gathers the content details **before** the page
is written; the Status column of this ADR is updated as sections land.

Status legend: `exists` (page exists, needs rewrite/rework/move) · `planned`
(issue open, page not written) · `done` (page written, builds, linked in the
sidebar).

### Proposed ToC

| #   | Section                                             | Site page                                              | Status  | Issue |
| --- | --------------------------------------------------- | ------------------------------------------------------ | ------- | ----- |
| 1   | What is Vormen (landing, one simple drawing inline) | `site/docs/intro.md`                                   | exists  | #42   |
| 1.1 | Requirements                                        | `site/docs/requirements.md`                            | planned | #43   |
| 1.2 | Set up your first drawing                           | `site/docs/quickstart.md`                              | exists  | #44   |
| 1.3 | Next steps                                          | `site/docs/next-steps.md`                              | planned | #45   |
| 2   | TypeScript, SVG and development tools (chapter)     | `site/docs/foundations/index.md`                       | planned | #46   |
| 2.1 | TypeScript: why, and how it differs from JavaScript | `site/docs/foundations/typescript.md`                  | planned | #47   |
| 2.2 | SVG: why, and how it differs from canvas            | `site/docs/foundations/svg.md`                         | planned | #48   |
| 2.3 | Vormen vs Canvas-sketch                             | `site/docs/foundations/vs-canvas-sketch.md`            | planned | #49   |
| 2.4 | Vormen vs p5.js                                     | `site/docs/foundations/vs-p5js.md`                     | planned | #50   |
| 2.5 | Vormen vs OpenRNDR                                  | `site/docs/foundations/vs-openrndr.md`                 | planned | #51   |
| 3   | Vormen building blocks (chapter)                    | `site/docs/building-blocks/index.md`                   | planned | #53   |
| 3.1 | Drawing — ergonomic SVG setup                       | `site/docs/building-blocks/drawing.md`                 | planned | #54   |
| 3.2 | Vormen + Settings — CLI program and web app         | `site/docs/building-blocks/vormen-settings.md`         | planned | #55   |
| 3.3 | Utils — ergonomic tools for creative coding         | `site/docs/building-blocks/utils.md`                   | planned | #56   |
| 4   | Making drawings (chapter)                           | `site/docs/making-drawings/index.md`                   | planned | #57   |
| 4.1 | Draw basic shapes (intro to SVG)                    | `site/docs/making-drawings/basic-shapes.md`            | planned | #58   |
| 4.2 | Draw curves and shapes (pathData + PathBuilder)     | `site/docs/making-drawings/curves-and-shapes.md`       | planned | #59   |
| 4.3 | Draw grids (page layout in SVG + Grid builder)      | `site/docs/making-drawings/grids.md`                   | planned | #60   |
| 4.4 | Color (SVG color 101 + palette and scheme)          | `site/docs/making-drawings/color.md`                   | planned | #61   |
| 4.5 | Randomness (rand vs noise, seed, Random)            | `site/docs/making-drawings/randomness.md`              | planned | #62   |
| 4.6 | Vector, Point, Math (with examples)                 | `site/docs/making-drawings/vector-point-math.md`       | planned | #63   |
| 4.7 | Putting it all together                             | `site/docs/making-drawings/putting-it-all-together.md` | planned | #64   |
| 4.8 | …? (candidates: Typography, Metadata)               | `site/docs/making-drawings/…`                          | planned | —     |
| 5   | Running the drawing (chapter)                       | `site/docs/running/index.md`                           | planned | #65   |
| 5.1 | Command line args (`--setting.*`, outfile)          | `site/docs/running/command-line-args.md`               | planned | #66   |
| 5.2 | render                                              | `site/docs/running/render.md`                          | planned | #67   |
| 5.3 | Settings inclusion in rendered files                | `site/docs/running/settings-in-output.md`              | planned | #68   |
| 5.4 | server (webapp, with screenshot)                    | `site/docs/running/server.md`                          | planned | #69   |
| 6   | Best practices                                      | `site/docs/best-practices.md`                          | planned | #70   |
| 7   | Further resources                                   | `site/docs/further-resources.md`                       | planned | #71   |
| 8   | Inspiration (gallery)                               | `site/docs/inspiration/` (moved from `examples/`)      | exists  | #72   |

### Existing content — how it maps onto the ToC

- `site/docs/cookbook/*` recipe pages are absorbed into chapter 4 sections
  (4.1–4.5) and chapter 5 (runner/settings → 3.2, 5.1–5.4), per the issue
  "Existing material" lists.
- `site/docs/examples/` becomes chapter 8 "Inspiration" (#72).
- `site/docs/modules/` (API reference) stays as the reference under chapter 3
  ("building blocks") or becomes its own chapter in a later iteration — decide
  when #53–#56 land.
- `site/docs/pick-and-choose.md` folds into 3.2; `site/docs/development.md` and
  `site/docs/releasing.md` move to a later "Contribute" chapter.
- `site/docs/modules/typography.md`, `modules/metadata.md`, `examples/fonts.md`
  are candidates for the open 4.8 slot.

## Process

1. Gather details per section in its issue (#42–#72): goal, questions to answer,
   existing material to fold in, done-criteria.
2. Write the page; every runnable snippet is a `` ```vorm `` block so the output
   SVG renders inline at build time (see `site/plugins/remark-vormen.ts`).
3. Mark the entry `done` in this ADR and restructure `site/sidebars.ts` to match
   the ToC.

## Consequences

- PR #40's persona-literal sidebar grouping is superseded by this ToC; when the
  new structure lands, the sidebar follows the ToC, not the personas.
- The personas remain a writing lens for authors: write so that both a web/UI
  designer and a seasoned developer can follow, without naming either in the
  navigation.
- New pages are cheap (one file under `site/docs/`), but each one is gated on
  its tracking issue being filled in first.
