/**
 * Vormen - Main execution module for running drawings.
 *
 * This module provides the Vormen function, render, and serve.
 * The Vormen function turns a drawing factory into a runnable program.
 * It supports two modes:
 * - Render mode (default): renders the drawing to an SVG file on disk
 * - Serve mode: serves a web app with the SVG and a settings UI
 *
 * Render mode resolves its output path from the reserved `filename` setting
 * (a template, default `saves/${drawingname}-${timestamp}.svg`, `-` for
 * stdout) and backs up an existing target unless the reserved `backup`
 * setting is false. See ADR-0009 and the filename module.
 */
import { Option, program } from "commander";
import {
  Settings,
  type SettingsData,
  type SettingsSchema,
} from "../settings/settings.ts";
import type { DrawFunction } from "./types.ts";
import { DEFAULT_FILENAME } from "./filename.ts";
import { render } from "./render.ts";
import { serve } from "./server.ts";

/**
 * Default settings for a drawing, passed to Vormen. Either a schema (a plain
 * SettingsData object whose values define each setting's canonical type and
 * default), or a Settings instance created with `Settings.parse()`.
 */
export type VormenSettings<TSchema extends SettingsSchema> = TSchema;

/**
 * Main Vormen function - the entry point for running a drawing.
 *
 * This function:
 * - Parses command-line arguments for options (--port) and settings
 *   overrides (--settings.key=value)
 * - Merges command-line overrides with default settings
 * - Either renders to a file/stdout or starts a web server
 *
 * The runner injects two reserved settings into the defaults: `filename`
 * (the output path template) and `backup` (back up an existing output file,
 * default true). A drawing may define its own defaults for these keys.
 *
 * DrawFn and Vormen do not depend on the Settings class: the drawing receives
 * its settings as a SettingsData record and can parse them with
 * `Settings.parse()` or any settings implementation of its choice.
 *
 * @param draw - The drawing factory function
 * @param defaultSettings - Default settings for the drawing (a schema or a
 * Settings instance)
 */
export function Vormen<TSchema extends SettingsSchema>(
  draw: DrawFunction,
  defaultSettings: VormenSettings<TSchema>,
): void {
  const ownDefaults: SettingsData = defaultSettings instanceof Settings
    ? defaultSettings.asRecord()
    : { ...defaultSettings };
  const defaults: SettingsData = {
    filename: DEFAULT_FILENAME,
    backup: true,
    ...ownDefaults,
  };
  const settingsOpts = Object.entries(defaults).map(([name, def]) => ({
    name,
    default: String(def),
  }));
  program
    .name("Vormen drawing")
    .description("Run your drawing");
  program
    .command("serve")
    .description(
      "Start a web server to preview and interact with your drawing",
    )
    .option("-p,--port <port>", "Port to listen on", "1337")
    .action(({ port }) => {
      serve(draw, ownDefaults, port);
    });
  const renderCommand = program
    .command("render")
    .description(
      "Render your drawing to a file (see --settings.filename) or stdout",
    )
    .action(async (opts) => {
      const overrides = extractSettings(opts);
      // Parse the merged settings against the defaults schema so CLI string
      // values become their canonical types (e.g. backup "false" -> false)
      // before they reach render() and the draw function.
      const settings = Settings.parse(defaults, { ...defaults, ...overrides })
        .asRecord();
      await render(draw, settings);
    });
  const extractSettings = (opts: object): SettingsData => {
    const prefixes = ["s.", "setting.", "settings."];
    const overrides: SettingsData = {};
    for (const [key, value] of Object.entries(opts)) {
      const prefix = prefixes.find((candidate) => key.startsWith(candidate));
      if (prefix) {
        overrides[key.slice(prefix.length)] = value;
      }
    }
    return overrides;
  };
  settingsOpts.forEach((opt) => {
    const flags = (prefix: string) => `--${prefix}${opt.name} <value>`;
    renderCommand.addOption(
      new Option(flags("settings."), `Setting for ${opt.name}`),
    );
    for (const prefix of ["setting.", "s."]) {
      renderCommand.addOption(
        new Option(flags(prefix), `Setting for ${opt.name}`).hideHelp(),
      );
    }
  });
  program.parse(process.argv);
}
