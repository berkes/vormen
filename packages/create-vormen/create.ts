#!/usr/bin/env node

/**
 * create-vormen - CLI entry point
 *
 * This module provides a command-line interface for scaffolding new Vormen
 * drawing projects. It copies a default template file (ts-simple.ts) to the
 * target directory.
 *
 * The template creates a basic A4-sized SVG drawing with a single square,
 * demonstrating the core Drawing and Vormen APIs.
 *
 * Usage:
 *   create-vormen [name]
 *   npx @berkes/create-vormen my-project
 *   deno create jsr:@berkes/create-vormen my-project
 */

import { program } from "commander";
import fs from "node:fs";
import path from "node:path";

const templateUrl = new URL("./templates/ts-simple.ts", import.meta.url);

async function readTemplate(url: URL): Promise<string> {
  if (url.protocol === "file:") {
    return fs.readFileSync(url, "utf-8");
  }
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(
      `Could not load template from ${url}: HTTP ${response.status}`,
    );
  }
  return response.text();
}

program
  .name("create-vormen")
  .description("Create a new Vormen drawing project")
  .argument("[name]", "Project name", ".")
  .action(async (name: string) => {
    const targetDir = path.resolve(process.cwd(), name);
    const targetPath = path.join(targetDir, "drawing.ts");

    // Create directory if it doesn't exist
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }

    // Read and write template
    const templateContent = await readTemplate(templateUrl);
    fs.writeFileSync(targetPath, templateContent);

    console.log(`Created Vormen project in "${targetDir}"`);
    console.log("\nNext steps:");
    console.log(`  cd ${name}`);
    console.log(`  deno run drawing.ts serve`);
    console.log(`  deno run drawing.ts render --settings.filename=drawing.svg`);
  });

await program.parseAsync(process.argv);
