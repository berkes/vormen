import { assertEquals, assertMatch } from "@std/assert";
import {
  backupPath,
  DEFAULT_FILENAME,
  interpolateFilename,
  timestampString,
} from "./filename.ts";

Deno.test("interpolateFilename leaves a fixed string unchanged", () => {
  assertEquals(
    interpolateFilename("saves/flow_field.svg", { drawingname: "x" }),
    "saves/flow_field.svg",
  );
});

Deno.test("interpolateFilename replaces allowlisted variables", () => {
  const vars = { drawingname: "flow_field", timestamp: "2026-01-01-00-00-00" };
  assertEquals(
    interpolateFilename("saves/${drawingname}-${timestamp}.svg", vars),
    "saves/flow_field-2026-01-01-00-00-00.svg",
  );
});

Deno.test("interpolateFilename replaces settings variables", () => {
  const vars = { "settings.seed": "abc123" };
  assertEquals(
    interpolateFilename("saves/out-${settings.seed}.svg", vars),
    "saves/out-abc123.svg",
  );
});

Deno.test("interpolateFilename throws on unknown variables", () => {
  const error = assertRejectsSync(
    () => interpolateFilename("saves/${bogus}.svg", { drawingname: "x" }),
  );
  assertMatch(error.message, /bogus/);
});

Deno.test("interpolateFilename does not evaluate javascript", () => {
  // Anything that is not on the allowlist must throw, never evaluate.
  for (
    const template of [
      "${process.env.HOME}/out.svg",
      "${require('child_process').exec('rm -rf /')}",
      "${Deno.readTextFile('/etc/passwd')}",
    ]
  ) {
    const error = assertRejectsSync(() => interpolateFilename(template, {}));
    assertMatch(error.message, /Unknown variable/);
  }
});

Deno.test("interpolateFilename does not re-scan replacement values", () => {
  // A setting whose value itself looks like a placeholder must be inserted
  // literally, not interpolated recursively.
  const vars = { "settings.seed": "${drawingname}" };
  assertEquals(
    interpolateFilename("out-${settings.seed}.svg", vars),
    "out-${drawingname}.svg",
  );
});

Deno.test("timestampString formats as YYYY-MM-DD-HH-MM-SS", () => {
  const ts = timestampString(new Date("2026-12-08T13:14:15.999Z"));
  assertMatch(ts, /^\d{4}-\d{2}-\d{2}-\d{2}-\d{2}-\d{2}$/);
});

Deno.test("DEFAULT_FILENAME uses drawingname and timestamp", () => {
  assertEquals(DEFAULT_FILENAME, "saves/${drawingname}-${timestamp}.svg");
});

Deno.test("backupPath appends the timestamp before the extension", async () => {
  const dir = await Deno.makeTempDir();
  try {
    const path = `${dir}/drawing.svg`;
    await Deno.writeTextFile(path, "old");
    assertEquals(
      await backupPath(path, "2026-01-01-00-00-00"),
      `${dir}/drawing-2026-01-01-00-00-00.svg`,
    );
  } finally {
    await Deno.remove(dir, { recursive: true });
  }
});

Deno.test("backupPath adds a counter when the backup already exists", async () => {
  const dir = await Deno.makeTempDir();
  try {
    await Deno.writeTextFile(`${dir}/drawing.svg`, "old");
    await Deno.writeTextFile(`${dir}/drawing-2026-01-01-00-00-00.svg`, "older");
    assertEquals(
      await backupPath(`${dir}/drawing.svg`, "2026-01-01-00-00-00"),
      `${dir}/drawing-2026-01-01-00-00-00-2.svg`,
    );
    await Deno.writeTextFile(
      `${dir}/drawing-2026-01-01-00-00-00-2.svg`,
      "oldest",
    );
    assertEquals(
      await backupPath(`${dir}/drawing.svg`, "2026-01-01-00-00-00"),
      `${dir}/drawing-2026-01-01-00-00-00-3.svg`,
    );
  } finally {
    await Deno.remove(dir, { recursive: true });
  }
});

Deno.test("backupPath handles paths without extension", async () => {
  const dir = await Deno.makeTempDir();
  try {
    assertEquals(
      await backupPath(`${dir}/drawing`, "2026-01-01-00-00-00"),
      `${dir}/drawing-2026-01-01-00-00-00`,
    );
  } finally {
    await Deno.remove(dir, { recursive: true });
  }
});

// assertRejects is for promises; interpolateFilename is sync.
function assertRejectsSync(fn: () => unknown): Error {
  try {
    fn();
  } catch (error) {
    return error as Error;
  }
  throw new Error("Expected function to throw, but it did not");
}
