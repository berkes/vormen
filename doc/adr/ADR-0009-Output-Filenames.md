# ADR-0009: Output filenames, backups and atomic writes

|           |                      |
| --------- | -------------------- |
| Status    | Accepted             |
| Date      | 2026-12-15           |
| Deciders  | Bèr Kessels (berkes) |
| Consulted | —                    |

## Context and Problem Statement

Render mode writes one SVG per run. Today the destination is either
`--outfile <path>` (overwritten in place on every run) or, when omitted,
`saves/[drawingfilename]-[timestamp].svg`. Neither fits the watch-mode workflow
(`deno run -A --watch flow_field.ts render ...`): an explicit `--outfile` keeps
a stable path for an auto-reloading image viewer, but every run destroys the
previous artwork, and the in-place truncation can leave the viewer reading a
half-written SVG.

We need one mechanism that (a) gives a stable, always-complete file for the
viewer, (b) never destroys a previously saved artwork in `saves/`, and (c) lets
users address outputs by run properties such as the seed. This ADR refines the
render-mode section of [ADR-0001](ADR-0001-Running-Drawings.md); it supersedes
ADR-0001's `--outfile` bullet.

## Decision Drivers

- Never silently destroy files in `saves/` (project rule: `saves/` holds
  artworks and must not be deleted).
- The stable output path must always contain a complete SVG, so hot-reloading
  viewers never render a truncated file.
- Filename customization must not become a code-evaluation channel: templates
  interpolate only a fixed allowlist of values.
- One way to configure the destination, with good defaults (project API
  guideline).

## Considered Options

1. Timestamped write plus a symlink at a stable name (viewer opens the symlink).
2. Stable file plus "backup existing": move an existing target to a timestamped
   name before writing.
3. Filename template setting (`settings.filename`) with allowlist interpolation,
   plus a `settings.backup` flag, plus always-atomic writes.

## Decision Outcome

Chosen option: **3**, because it subsumes the other two as two orthogonal axes —
the template decides _which path a run writes to_, the backup flag decides _what
happens to an existing file at that path_ — and atomic writes (temp file +
rename) make the stable path safe for hot-reloading viewers without symlinks.
Option 1 was rejected: viewers watch the inode they opened, and re-pointing a
symlink at a new inode does not reliably trigger a reload, while atomically
replacing a real file at the watched path does; symlinks also add Windows and
tooling friction. Option 2 alone was rejected because it cannot express seed- or
timestamp-addressed outputs.

### The mechanism

- `settings.filename` (string, default `saves/${drawingname}-${timestamp}.svg`)
  is the output path. It is a template, not code: `${name}` placeholders are
  replaced from a fixed allowlist only — `drawingname` (the drawing script's
  basename without extension), `timestamp` (`YYYY-MM-DD-HH-MM-SS`), and every
  setting as `settings.<name>` (e.g. `${settings.seed}`). An unknown placeholder
  throws an error listing the available names. Replacement values are inserted
  literally and never re-scanned, so a setting value containing `${...}` cannot
  trigger further interpolation. The value `-` writes to stdout.
- `settings.backup` (boolean, default `true`): when the resolved path already
  exists, it is first preserved as `<name>-<timestamp>.svg` (with a `-2`, `-3`,
  ... suffix on collision) in the same directory — by hard link where the
  filesystem supports it, otherwise by an atomic copy (temp file + rename) — and
  the target is then replaced in place by the atomic write below. With the
  default template this only triggers on same-second collisions; with a stable
  template it preserves every run. `--settings.backup=false` restores plain
  overwrite. The existing file is deliberately _not_ renamed to the backup name:
  move-tracking file watchers (GIO `WATCH_MOVES`, inotify rename pairs — e.g.
  GNOME Loupe) follow a renamed file to its new name, so renaming
  `saves/foo.svg` away would make the viewer keep showing the backup instead of
  the fresh `saves/foo.svg`. An in-place rename-over of the watched path is the
  event those viewers reload on.
- Writes are always atomic: the SVG is written to a temp file in the same
  directory and renamed over the target (on Windows, where rename-over fails,
  the target is removed first).
- `filename` and `backup` are reserved runner settings. They are injected into
  the defaults by `Vormen()`, exposed as `--settings.filename` /
  `--settings.backup`, stripped before the drawing's `draw` function runs, and
  not shown in the serve-mode settings form. A drawing may define its own
  defaults for these keys.
- `--outfile` is removed; `--settings.filename` replaces it. Pre-1.0, no
  backwards compatibility is offered.

### Consequences

- Good: watch-mode with `--settings.filename=saves/flow_field.svg` gives the
  viewer a stable, always-complete file while every previous run survives as a
  timestamped backup; because the stable path is only ever replaced in place
  (never renamed away), auto-reloading viewers — including move-tracking ones
  like Loupe — reload `saves/flow_field.svg` on every run;
  `--settings.filename=saves/${drawingname}-${settings.seed}.svg` gives
  seed-addressed outputs where re-running the same seed atomically replaces the
  same artwork.
- Good: no symlinks, no code evaluation in templates; unknown placeholders fail
  loudly instead of writing to an unexpected path.
- Bad: same-second runs with the default template produce backup files instead
  of overwriting (accepted: nothing in `saves/` is ever destroyed).
- Bad: on Windows the atomic write degrades to remove-then-rename when the
  target exists (small non-atomic window, Windows only).

## Validation

- Unit tests for `interpolateFilename` (allowlist, unknown-var error, no
  recursive interpolation, no code evaluation), `backupPath` (timestamp suffix,
  collision counter), and `render` (template resolution, backup on by default,
  `backup=false`, stdout via `-`, no leftover temp files).
- Integration tests run a drawing through the CLI: stdout via
  `--settings.filename=-`, fixed filename with backup on the second run,
  `${settings.*}` interpolation, and failure on an unknown placeholder.
- `just check-all` reports no errors.

## More Information

- Workflows enabled:
  `deno run -A --watch flow_field.ts render --settings.filename=saves/flow_field.svg`
  (stable file for the viewer, history in timestamped backups) and
  `deno run flow_field.ts render --settings.filename='saves/${drawingname}-${settings.seed}.svg'`.
