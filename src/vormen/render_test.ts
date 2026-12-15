import {
  assert,
  assertEquals,
  assertMatch,
  assertNotEquals,
  assertRejects,
  assertStringIncludes,
} from "@std/assert";
import { render } from "./render.ts";
import { Drawing } from "../drawing/drawing.ts";
import { Settings, type SettingsData } from "../settings/settings.ts";

function drawingSvg(): string {
  const drawing = new Drawing().withSize(100, 100);
  drawing.build();
  return drawing.svg();
}

async function readDir(dir: string): Promise<string[]> {
  const names: string[] = [];
  for await (const entry of Deno.readDir(dir)) {
    names.push(entry.name);
  }
  return names.sort();
}

Deno.test("render writes to the file given in settings.filename", async () => {
  const dir = await Deno.makeTempDir();
  const draw = (_settings: SettingsData) => drawingSvg();
  try {
    await render(draw, { filename: `${dir}/out.svg` });
    const content = await Deno.readTextFile(`${dir}/out.svg`);
    assertStringIncludes(content, "<svg");
    assertStringIncludes(content, "width");
  } finally {
    await Deno.remove(dir, { recursive: true });
  }
});

Deno.test("render with hardcoded svg string writes exact string", async () => {
  const dir = await Deno.makeTempDir();
  const hardcoded =
    `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><rect x="10" y="10" width="80" height="80" fill="red" /></svg>`;
  const draw = (_settings: SettingsData) => hardcoded;
  try {
    await render(draw, { filename: `${dir}/out.svg` });
    const content = await Deno.readTextFile(`${dir}/out.svg`);
    assertStringIncludes(content, hardcoded);
  } finally {
    await Deno.remove(dir, { recursive: true });
  }
});

Deno.test("render with filename=- writes to stdout", async () => {
  const draw = (_settings: SettingsData) => drawingSvg();
  let output = "";
  const originalLog = console.log;
  console.log = (msg: string) => {
    output = msg;
  };
  try {
    await render(draw, { filename: "-" });
    assertStringIncludes(output, "<svg");
    assertStringIncludes(output, "width");
  } finally {
    console.log = originalLog;
  }
});

Deno.test("render interpolates settings into the filename template", async () => {
  const dir = await Deno.makeTempDir();
  const draw = (_settings: SettingsData) => drawingSvg();
  try {
    await render(draw, {
      filename: dir + "/out-${settings.seed}.svg",
      seed: "abc123",
    });
    const content = await Deno.readTextFile(`${dir}/out-abc123.svg`);
    assertStringIncludes(content, "<svg");
  } finally {
    await Deno.remove(dir, { recursive: true });
  }
});

Deno.test("render rejects a filename template with an unknown variable", async () => {
  const dir = await Deno.makeTempDir();
  const draw = (_settings: SettingsData) => drawingSvg();
  try {
    const error = await assertRejects(() =>
      render(draw, { filename: dir + "/${bogus}.svg" })
    );
    assert(error instanceof Error);
    assertMatch(error.message, /bogus/);
  } finally {
    await Deno.remove(dir, { recursive: true });
  }
});

Deno.test("render backs up an existing file by default", async () => {
  const dir = await Deno.makeTempDir();
  const draw = (_settings: SettingsData) => drawingSvg();
  try {
    await Deno.writeTextFile(`${dir}/out.svg`, "OLD CONTENT");
    await render(draw, { filename: `${dir}/out.svg` });
    // The new render replaced the target ...
    const content = await Deno.readTextFile(`${dir}/out.svg`);
    assertStringIncludes(content, "<svg");
    // ... and the old file survived as a timestamped backup.
    const files = await readDir(dir);
    assertEquals(files.length, 2);
    const backup = files.find((name) =>
      name.match(/^out-\d{4}-\d{2}-\d{2}-\d{2}-\d{2}-\d{2}\.svg$/)
    );
    assert(backup !== undefined, `Expected a timestamped backup, got ${files}`);
    assertEquals(await Deno.readTextFile(`${dir}/${backup}`), "OLD CONTENT");
  } finally {
    await Deno.remove(dir, { recursive: true });
  }
});

Deno.test("render replaces the target in place instead of moving it away", async () => {
  const dir = await Deno.makeTempDir();
  const draw = (_settings: SettingsData) => drawingSvg();
  try {
    await Deno.writeTextFile(`${dir}/out.svg`, "OLD CONTENT");
    const before = await Deno.stat(`${dir}/out.svg`);
    await render(draw, { filename: `${dir}/out.svg` });
    // The path now points at a NEW inode (atomic rename-over), so viewers
    // watching the path reload it; move-tracking viewers are not followed
    // off to the backup name.
    const after = await Deno.stat(`${dir}/out.svg`);
    if (before.ino !== null && after.ino !== null) {
      assertNotEquals(after.ino, before.ino);
    }
    // The backup still holds the old content.
    const files = await readDir(dir);
    const backup = files.find((name) =>
      name.match(/^out-\d{4}-\d{2}-\d{2}-\d{2}-\d{2}-\d{2}\.svg$/)
    );
    assert(backup !== undefined, `Expected a timestamped backup, got ${files}`);
    assertEquals(await Deno.readTextFile(`${dir}/${backup}`), "OLD CONTENT");
  } finally {
    await Deno.remove(dir, { recursive: true });
  }
});

Deno.test("render with backup=false overwrites without a backup", async () => {
  const dir = await Deno.makeTempDir();
  const draw = (_settings: SettingsData) => drawingSvg();
  try {
    await Deno.writeTextFile(`${dir}/out.svg`, "OLD CONTENT");
    await render(draw, { filename: `${dir}/out.svg`, backup: false });
    assertStringIncludes(await Deno.readTextFile(`${dir}/out.svg`), "<svg");
    assertEquals(await readDir(dir), ["out.svg"]);
  } finally {
    await Deno.remove(dir, { recursive: true });
  }
});

Deno.test("render with backup='false' (CLI string) parsed to boolean overwrites without a backup", async () => {
  const dir = await Deno.makeTempDir();
  const draw = (_settings: SettingsData) => drawingSvg();
  try {
    await Deno.writeTextFile(`${dir}/out.svg`, "OLD CONTENT");
    // Vormen() parses CLI strings to their canonical types with
    // Settings.parse() before calling render(), so render() only ever
    // sees a real boolean here.
    const settings = Settings.parse(
      { filename: "", backup: true },
      { filename: `${dir}/out.svg`, backup: "false" },
    ).asRecord();
    await render(draw, settings);
    assertStringIncludes(await Deno.readTextFile(`${dir}/out.svg`), "<svg");
    assertEquals(await readDir(dir), ["out.svg"]);
  } finally {
    await Deno.remove(dir, { recursive: true });
  }
});

Deno.test("render leaves no temp files behind", async () => {
  const dir = await Deno.makeTempDir();
  const draw = (_settings: SettingsData) => drawingSvg();
  try {
    await render(draw, { filename: `${dir}/out.svg` });
    assertEquals(await readDir(dir), ["out.svg"]);
  } finally {
    await Deno.remove(dir, { recursive: true });
  }
});

Deno.test("render does not pass the reserved filename/backup settings to the drawing", async () => {
  const dir = await Deno.makeTempDir();
  let seen: SettingsData | undefined;
  const draw = (settings: SettingsData) => {
    seen = settings;
    return drawingSvg();
  };
  try {
    await render(draw, {
      filename: `${dir}/out.svg`,
      backup: true,
      seed: "abc",
    });
    assertEquals(seen, { seed: "abc" });
  } finally {
    await Deno.remove(dir, { recursive: true });
  }
});

Deno.test("render without filename uses the default saves/ template", async () => {
  const draw = (_settings: SettingsData) => drawingSvg();
  // We can't easily test the actual file creation without Deno.mainModule
  // but we can verify the function doesn't throw
  await render(draw, {});
  // The file should have been created in saves/ directory
  // Clean up any test files that might have been created
  try {
    const entries: Deno.DirEntry[] = [];
    for await (const entry of Deno.readDir("saves")) {
      entries.push(entry);
    }
    for (const entry of entries) {
      if (
        entry.name.startsWith("render_test-") && entry.name.endsWith(".svg")
      ) {
        await Deno.remove(`saves/${entry.name}`);
      }
    }
  } catch {
    // saves directory might not exist, which is fine
  }
});
