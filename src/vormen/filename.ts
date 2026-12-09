/**
 * Filename module for Vormen render runs.
 *
 * Resolves the output path for a render run from the `filename` setting.
 * The filename is a template: `${name}` placeholders are replaced from a
 * fixed allowlist only (see interpolateFilename). Templates are never
 * evaluated as code, and replacement values are inserted literally, never
 * re-scanned.
 */
import type { SettingsData } from "../settings/settings.ts";

/**
 * Default filename template: saves/[drawingname]-[timestamp].svg
 */
export const DEFAULT_FILENAME = "saves/${drawingname}-${timestamp}.svg";

/**
 * Format a date as YYYY-MM-DD-HH-MM-SS (ISO, but filesystem-safe).
 */
export function timestampString(date: Date): string {
  return date.toISOString().replace("T", "-").replace(/:/g, "-").split(".")[0];
}

/**
 * The drawing's name: the basename of the main module (the drawing script),
 * without extension. Falls back to "drawing" outside a main module.
 */
export function drawingName(): string {
  try {
    const pathname = new URL(Deno.mainModule).pathname;
    const basename = pathname.split("/").pop() || "drawing";
    return basename.replace(/\.[^.]+$/, "");
  } catch {
    return "drawing";
  }
}

/**
 * Interpolate a filename template against an allowlist of variables.
 *
 * Only `${name}` placeholders whose name exists in `vars` are replaced;
 * anything else throws. This is deliberately not JavaScript interpolation:
 * templates can never evaluate code or reach interpreter globals. Replacement
 * values are inserted literally and are not re-scanned for placeholders.
 *
 * @param template The filename template, e.g. `saves/${drawingname}.svg`
 * @param vars The allowlisted variables, e.g. `{ drawingname: "flow_field" }`
 * @returns The resolved filename
 */
export function interpolateFilename(
  template: string,
  vars: Record<string, string>,
): string {
  return template.replace(/\$\{([^}]+)\}/g, (_match, name: string) => {
    if (name in vars) {
      return vars[name];
    }
    throw new Error(
      `Unknown variable "\${${name}}" in filename template "${template}". ` +
        `Available variables: ${Object.keys(vars).join(", ")}`,
    );
  });
}

/**
 * Build the allowlist of variables for a render run: the reserved
 * `drawingname` and `timestamp`, plus every setting as `settings.<name>`.
 */
export function filenameVars(settings: SettingsData): Record<string, string> {
  const vars: Record<string, string> = {
    drawingname: drawingName(),
    timestamp: timestampString(new Date()),
  };
  for (const [key, value] of Object.entries(settings)) {
    vars[`settings.${key}`] = String(value);
  }
  return vars;
}

/**
 * Resolve the output filename for a render run from its settings.
 * Reads the `filename` setting (default DEFAULT_FILENAME) and interpolates
 * it against the run's variables. The value `-` means stdout.
 */
export function resolveFilename(settings: SettingsData): string {
  const template = String(settings.filename ?? DEFAULT_FILENAME);
  return interpolateFilename(template, filenameVars(settings));
}

/**
 * Compute the backup path for an existing output file: the timestamp is
 * inserted before the extension (`drawing.svg` becomes
 * `drawing-2026-01-01-00-00-00.svg`). When that path also exists, a counter
 * is appended (`-2`, `-3`, ...). The returned path does not exist yet.
 */
export async function backupPath(
  path: string,
  timestamp: string,
): Promise<string> {
  const dot = path.lastIndexOf(".");
  const base = dot === -1 ? path : path.slice(0, dot);
  const ext = dot === -1 ? "" : path.slice(dot);
  let candidate = `${base}-${timestamp}${ext}`;
  let counter = 2;
  while (await exists(candidate)) {
    candidate = `${base}-${timestamp}-${counter}${ext}`;
    counter += 1;
  }
  return candidate;
}

async function exists(path: string): Promise<boolean> {
  try {
    await Deno.stat(path);
    return true;
  } catch {
    return false;
  }
}
