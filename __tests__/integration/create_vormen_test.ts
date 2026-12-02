import { assertEquals } from "@std/assert";

const createScript = new URL(
  "../../packages/create-vormen/create.ts",
  import.meta.url,
).pathname;
const templatePath = new URL(
  "../../packages/create-vormen/templates/ts-simple.ts",
  import.meta.url,
).pathname;

Deno.test("create-vormen writes drawing.ts from the template into the target directory", async () => {
  const targetDir = await Deno.makeTempDir();
  try {
    const command = new Deno.Command(Deno.execPath(), {
      args: ["run", "--allow-all", createScript, targetDir],
      cwd: new URL(".", import.meta.url).pathname,
    });
    const { code, stderr } = await command.output();
    const stderrText = new TextDecoder().decode(stderr);

    assertEquals(code, 0, `exit code nonzero. Error: ${stderrText}`);

    const expected = await Deno.readTextFile(templatePath);
    const actual = await Deno.readTextFile(`${targetDir}/drawing.ts`);
    assertEquals(actual, expected);
  } finally {
    await Deno.remove(targetDir, { recursive: true });
  }
});

Deno.test("create-vormen scaffolds a named directory relative to the cwd", async () => {
  const cwd = await Deno.makeTempDir();
  try {
    const command = new Deno.Command(Deno.execPath(), {
      args: ["run", "--allow-all", createScript, "my-drawing"],
      cwd,
    });
    const { code, stderr } = await command.output();
    const stderrText = new TextDecoder().decode(stderr);

    assertEquals(code, 0, `exit code nonzero. Error: ${stderrText}`);

    const expected = await Deno.readTextFile(templatePath);
    const actual = await Deno.readTextFile(`${cwd}/my-drawing/drawing.ts`);
    assertEquals(actual, expected);
  } finally {
    await Deno.remove(cwd, { recursive: true });
  }
});
