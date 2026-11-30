# ADR-0008: Docs guide structure — proposed table of contents modeled on the OPENRNDR guide

|           |                       |
| --------- | --------------------- |
| Status    | proposed              |
| Date      | 2026-11-18            |
| Deciders  | @berkes               |
| Consulted | Vormen agent          |
| Informed  | Vormen contributors   |

## Context and Problem Statement

The docs site (ADR-0007) is currently organized by content type
(gallery / cookbook / modules / contributing), and PR #40 made the navigation
literally persona-based ("Make art with code" for designers, "Developer
reference" for developers). That is too literal: the two personas — a web/UI
designer making art with code, and a seasoned developer looking for tools to
make visuals through code — should be a **writing lens** (tone, examples,
wording), never the navigation structure.

Instead we model the docs on the OPENRNDR guide (<https://guide.openrndr.org/>):
a "What is X?" landing page with one simple program rendered inline, then a
short ToC (Requirements → Set up your first program → Next steps), then a
chapter on the language / output format / tools.

## Decision

Adopt the proposed table of contents below for the docs site. Each section is
tracked by a GitHub issue that gathers the content details **before** the page
is written; the Status column of this ADR is updated as sections land.

Status legend: `exists` (page exists, needs rewrite/rework) · `planned` (issue
open, page not written) · `done` (page written, builds, linked in the sidebar).

### Proposed ToC (PoC scope)

| #   | Section                                             | Site page                              | Status  | Issue |
| --- | --------------------------------------------------- | -------------------------------------- | ------- | ----- |
| 1   | What is Vormen (landing, one simple drawing inline) | `site/docs/intro.md`                   | exists  | #42   |
| 1.1 | Requirements                                        | `site/docs/requirements.md`            | planned | #43   |
| 1.2 | Set up your first drawing                           | `site/docs/quickstart.md`              | exists  | #44   |
| 1.3 | Next steps                                          | `site/docs/next-steps.md`              | planned | #45   |
| 2   | TypeScript, SVG and development tools (chapter)     | `site/docs/foundations/index.md`       | planned | #46   |
| 2.1 | TypeScript: why, and how it differs from JavaScript | `site/docs/foundations/typescript.md`  | planned | #47   |
| 2.2 | SVG: why, and how it differs from canvas            | `site/docs/foundations/svg.md`         | planned | #48   |
| 2.3 | Vormen vs Canvas-sketch                             | `site/docs/foundations/vs-canvas-sketch.md` | planned | #49 |
| 2.4 | Vormen vs p5.js                                     | `site/docs/foundations/vs-p5js.md`     | planned | #50   |
| 2.5 | Vormen vs OpenRNDR                                  | `site/docs/foundations/vs-openrndr.md` | planned | #51   |

### Existing content — placement decided in a later iteration

These pages stay on the site and will be slotted into later chapters (e.g.
"Drawing with Vormen", "Cookbook", "API reference", "Contribute") once the PoC
ToC above has landed:

- Gallery: `site/docs/examples/`
- Cookbook: `site/docs/cookbook/`
- API reference: `site/docs/modules/`
- `site/docs/pick-and-choose.md`, `site/docs/development.md`, `site/docs/releasing.md`

## Process

1. Gather details per section in its issue (#42–#51): goal, questions to
   answer, existing material to fold in, done-criteria.
2. Write the page; every runnable snippet is a ` ```vorm ` block so the output
   SVG renders inline at build time (see `site/plugins/remark-vormen.ts`).
3. Mark the entry `done` in this ADR and restructure `site/sidebars.ts` to
   match the ToC.

## Consequences

- PR #40's persona-literal sidebar grouping is superseded by this ToC; when the
  new structure lands, the sidebar follows the ToC, not the personas.
- The personas remain in `## Writing guidance` for authors: write so that both
  a web/UI designer and a seasoned developer can follow, without naming either
  in the navigation.
- New pages are cheap (one file under `site/docs/`), but each one is gated on
  its tracking issue being filled in first.
