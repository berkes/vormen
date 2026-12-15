/**
 * Render module for Vormen drawings.
 *
 * This module provides the rendering functionality for the Vormen library.
 * The output path comes from the `filename` setting (a template, see the
 * filename module); the value `-` writes to stdout. Writes are atomic (temp
 * file + rename over the target), and an existing target is first preserved
 * as a timestamped backup (hard link, or atomic copy as fallback) unless the
 * `backup` setting is false. The target path itself is never renamed away:
 * move-tracking file watchers (GIO WATCH_MOVES, inotify rename pairs, e.g.
 * GNOME Loupe) follow a renamed file to its new name, while an in-place
 * rename-over is the event they reload on. See ADR-0009.
 */
import type { DrawFunction, SettingsData } from "./types.ts";
import type { SettingValue } from "../settings/settings.ts";
import { backupPath, resolveFilename, timestampString } from "./filename.ts";

/**
 * Whether backups are enabled. Defaults to true; only an explicit boolean
 * false disables it. Callers pass canonically typed settings (see
 * `Settings.parse()`), so the value is a real boolean here, never a raw
 * string like "false".
 */
function backupEnabled(value: SettingValue | undefined): boolean {
  return value !== false;
}

async function exists(path: string): Promise<boolean> {
  try {
    await Deno.stat(path);
    return true;
  } catch {
    return false;
  }
}

/**
 * Write SVG to a file atomically: write to a temp file in the same directory,
 * then rename it over the target, so readers never see a half-written file.
 */
async function writeSvg(svg: string, outfile: string): Promise<void> {
  const dir = outfile.split("/").slice(0, -1).join("/");
  if (dir) {
    await Deno.mkdir(dir, { recursive: true });
  }
  const tmp = `${outfile}.tmp-${crypto.randomUUID()}`;
  try {
    await Deno.writeTextFile(tmp, svg);
    try {
      await Deno.rename(tmp, outfile);
    } catch {
      // Windows cannot rename over an existing file.
      await Deno.remove(outfile);
      await Deno.rename(tmp, outfile);
    }
  } catch (error) {
    await Deno.remove(tmp).catch(() => {});
    throw error;
  }
}

/**
 * Preserve an existing output file under a backup name without moving it:
 * hard-link it (O(1), atomic, preserves all metadata), falling back to an
 * atomic copy (temp file + rename) where hard links are unsupported. The
 * target path is left untouched here; writeSvg then replaces it in place via
 * rename, so path-watching viewers reload the stable path instead of
 * following the file to the backup name.
 */
async function backupExisting(outfile: string, backup: string): Promise<void> {
  try {
    await Deno.link(outfile, backup);
    return;
  } catch {
    // No hard-link support (or cross-device): fall through to an atomic copy.
  }
  const tmp = `${backup}.tmp-${crypto.randomUUID()}`;
  try {
    await Deno.copyFile(outfile, tmp);
    await Deno.rename(tmp, backup);
  } catch (error) {
    await Deno.remove(tmp).catch(() => {});
    throw error;
  }
}

/**
 * Main render function - invoke the factory and write the SVG.
 *
 * The output path is resolved from the reserved `filename` setting (default
 * `saves/${drawingname}-${timestamp}.svg`); `-` writes to stdout. When the
 * resolved path already exists it is preserved as a timestamped backup
 * first, unless the reserved `backup` setting is false. The reserved settings
 * are not passed on to the drawing.
 */
export async function render(
  draw: DrawFunction,
  settings: SettingsData,
): Promise<void> {
  const outfile = resolveFilename(settings);
  const drawingSettings = { ...settings };
  delete drawingSettings.filename;
  delete drawingSettings.backup;
  const svg = await draw(drawingSettings);
  if (outfile === "-") {
    console.log(svg);
    return;
  }
  if (backupEnabled(settings.backup) && await exists(outfile)) {
    await backupExisting(
      outfile,
      await backupPath(outfile, timestampString(new Date())),
    );
  }
  await writeSvg(svg, outfile);
}
