import { assertEquals, assertStringIncludes } from "@std/assert";

// Use the test drawing file in the same directory
const testDrawingPath =
  new URL("drawings/test_drawing.ts", import.meta.url).pathname;

Deno.test("render to stdout", async (t) => {
  const command = new Deno.Command(Deno.execPath(), {
    args: [
      "run",
      "--allow-all",
      testDrawingPath,
      "render",
      "--settings.filename=-",
    ],
    cwd: new URL(".", import.meta.url).pathname,
  });
  const { code, stdout, stderr } = await command.output();

  const stdoutText = new TextDecoder().decode(stdout);
  const stderrText = new TextDecoder().decode(stderr);

  assertEquals(code, 0, `exit code nonzero. Error: ${stderrText}`);
  t.assertSnapshot(stdoutText);
});

Deno.test("render to file", async (t) => {
  const outputFile = await Deno.makeTempFile({ suffix: ".svg" });

  try {
    const command = new Deno.Command(Deno.execPath(), {
      args: [
        "run",
        "--allow-all",
        testDrawingPath,
        "render",
        "--settings.filename=" + outputFile,
      ],
      cwd: new URL(".", import.meta.url).pathname,
    });
    const { code, stderr } = await command.output();

    const stderrText = new TextDecoder().decode(stderr);

    assertEquals(code, 0, `exit code nonzero. Error: ${stderrText}`);

    const svgContent = await Deno.readTextFile(outputFile);
    t.assertSnapshot(svgContent);
  } finally {
    await Deno.remove(outputFile);
  }
});

Deno.test("render passes settings overrides", async (t) => {
  const command = new Deno.Command(Deno.execPath(), {
    args: [
      "run",
      "--allow-all",
      testDrawingPath,
      "render",
      "--settings.filename=-",
      "--setting.size=200",
      "--setting.color=red",
    ],
    cwd: new URL(".", import.meta.url).pathname,
  });
  const { code, stdout, stderr } = await command.output();

  const stdoutText = new TextDecoder().decode(stdout);
  const stderrText = new TextDecoder().decode(stderr);

  assertEquals(code, 0, `exit code nonzero. Error: ${stderrText}`);
  t.assertSnapshot(stdoutText);
});

Deno.test("render with default filename generates saves/ file", async () => {
  const command = new Deno.Command(Deno.execPath(), {
    args: [
      "run",
      "--allow-all",
      testDrawingPath,
      "render",
    ],
    cwd: new URL(".", import.meta.url).pathname,
  });
  const { code, stderr } = await command.output();

  const stderrText = new TextDecoder().decode(stderr);
  assertEquals(code, 0, `exit code nonzero. Error: ${stderrText}`);

  // The file will be created in saves/ relative to cwd (integration dir)
  // because the default filename template is relative to cwd
  const savesDir = new URL("./saves/", import.meta.url).pathname;

  // Wait a bit for the file to be written
  await new Promise((resolve) => setTimeout(resolve, 100));

  try {
    const entries: Deno.DirEntry[] = [];
    for await (const entry of Deno.readDir(savesDir)) {
      entries.push(entry);
    }
    const testFiles = entries.filter((entry: Deno.DirEntry) =>
      entry.name.startsWith("test_drawing-") && entry.name.endsWith(".svg")
    );
    assertEquals(
      testFiles.length > 0,
      true,
      "Expected default filename to be created",
    );

    // Verify the filename matches the expected pattern
    const filename = testFiles[0].name;
    const match = filename.match(
      /^test_drawing-\d{4}-\d{2}-\d{2}-\d{2}-\d{2}-\d{2}\.svg$/,
    );
    assertEquals(
      match !== null,
      true,
      `Filename ${filename} does not match expected pattern`,
    );

    // Clean up the test file
    await Deno.remove(`${savesDir}${filename}`);
  } catch (error) {
    // If saves directory doesn't exist, that's a test failure
    throw new Error(
      `saves directory should exist with generated file: ${error}`,
    );
  }
});

Deno.test("render hardcoded svg string drawing", async () => {
  const drawingPath = new URL(
    "drawings/hardcoded_svg_drawing.ts",
    import.meta.url,
  ).pathname;
  const command = new Deno.Command(Deno.execPath(), {
    args: [
      "run",
      "--allow-all",
      drawingPath,
      "render",
      "--settings.filename=-",
    ],
    cwd: new URL(".", import.meta.url).pathname,
  });
  const { code, stdout, stderr } = await command.output();
  const stdoutText = new TextDecoder().decode(stdout);
  const stderrText = new TextDecoder().decode(stderr);
  assertEquals(code, 0, `exit code nonzero. Error: ${stderrText}`);
  assertEquals(
    stdoutText,
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="100" height="100" viewBox="0 0 100 100">\n    <rect x="10" y="10" width="80" height="80" fill="red" />\n  </svg>\n`,
  );
});

Deno.test("render settings drawing with schema-based typed settings", async () => {
  const drawingPath = new URL(
    "drawings/settings_drawing.ts",
    import.meta.url,
  ).pathname;
  const command = new Deno.Command(Deno.execPath(), {
    args: [
      "run",
      "--allow-all",
      drawingPath,
      "render",
      "--settings.filename=-",
    ],
    cwd: new URL(".", import.meta.url).pathname,
  });
  const { code, stdout, stderr } = await command.output();
  const stdoutText = new TextDecoder().decode(stdout);
  const stderrText = new TextDecoder().decode(stderr);
  assertEquals(code, 0, `exit code nonzero. Error: ${stderrText}`);
  // The default settings: text "Vormen" and strokeWidth 1 are used.
  assertStringIncludes(stdoutText, ">Vormen<");
  assertStringIncludes(stdoutText, 'stroke-width="1"');
});

Deno.test("render settings drawing with --setting overrides", async () => {
  const drawingPath = new URL(
    "drawings/settings_drawing.ts",
    import.meta.url,
  ).pathname;
  const command = new Deno.Command(Deno.execPath(), {
    args: [
      "run",
      "--allow-all",
      drawingPath,
      "render",
      "--settings.filename=-",
      "--setting.text=Hello Vormen",
      "--setting.strokeWidth=4",
    ],
    cwd: new URL(".", import.meta.url).pathname,
  });
  const { code, stdout, stderr } = await command.output();
  const stdoutText = new TextDecoder().decode(stdout);
  const stderrText = new TextDecoder().decode(stderr);
  assertEquals(code, 0, `exit code nonzero. Error: ${stderrText}`);
  // The overrides are parsed to their canonical types and used in the draw fn.
  assertStringIncludes(stdoutText, ">Hello Vormen<");
  assertStringIncludes(stdoutText, 'stroke-width="4"');
  assertStringIncludes(stdoutText, 'stroke="black"');
});

Deno.test("render stroke drawing without settings overrides", async () => {
  const drawingPath = new URL(
    "drawings/stroke_drawing.ts",
    import.meta.url,
  ).pathname;
  const command = new Deno.Command(Deno.execPath(), {
    args: [
      "run",
      "--allow-all",
      drawingPath,
      "render",
      "--settings.filename=-",
    ],
    cwd: new URL(".", import.meta.url).pathname,
  });
  const { code, stdout, stderr } = await command.output();
  const stdoutText = new TextDecoder().decode(stdout);
  const stderrText = new TextDecoder().decode(stderr);
  assertEquals(code, 0, `exit code nonzero. Error: ${stderrText}`);
  // The default strokeWidth 2 is used.
  assertStringIncludes(stdoutText, 'stroke-width="2"');
});

Deno.test("render stroke drawing with --settings override", async () => {
  const drawingPath = new URL(
    "drawings/stroke_drawing.ts",
    import.meta.url,
  ).pathname;
  const command = new Deno.Command(Deno.execPath(), {
    args: [
      "run",
      "--allow-all",
      drawingPath,
      "render",
      "--settings.filename=-",
      "--settings.strokeWidth=4",
    ],
    cwd: new URL(".", import.meta.url).pathname,
  });
  const { code, stdout, stderr } = await command.output();
  const stdoutText = new TextDecoder().decode(stdout);
  const stderrText = new TextDecoder().decode(stderr);
  assertEquals(code, 0, `exit code nonzero. Error: ${stderrText}`);
  assertStringIncludes(stdoutText, 'stroke-width="4"');
});

Deno.test("render stroke drawing with --setting override", async () => {
  const drawingPath = new URL(
    "drawings/stroke_drawing.ts",
    import.meta.url,
  ).pathname;
  const command = new Deno.Command(Deno.execPath(), {
    args: [
      "run",
      "--allow-all",
      drawingPath,
      "render",
      "--settings.filename=-",
      "--setting.strokeWidth=4",
    ],
    cwd: new URL(".", import.meta.url).pathname,
  });
  const { code, stdout, stderr } = await command.output();
  const stdoutText = new TextDecoder().decode(stdout);
  const stderrText = new TextDecoder().decode(stderr);
  assertEquals(code, 0, `exit code nonzero. Error: ${stderrText}`);
  assertStringIncludes(stdoutText, 'stroke-width="4"');
});

Deno.test("render stroke drawing with --s override", async () => {
  const drawingPath = new URL(
    "drawings/stroke_drawing.ts",
    import.meta.url,
  ).pathname;
  const command = new Deno.Command(Deno.execPath(), {
    args: [
      "run",
      "--allow-all",
      drawingPath,
      "render",
      "--settings.filename=-",
      "--s.strokeWidth=4",
    ],
    cwd: new URL(".", import.meta.url).pathname,
  });
  const { code, stdout, stderr } = await command.output();
  const stdoutText = new TextDecoder().decode(stdout);
  const stderrText = new TextDecoder().decode(stderr);
  assertEquals(code, 0, `exit code nonzero. Error: ${stderrText}`);
  assertStringIncludes(stdoutText, 'stroke-width="4"');
});

Deno.test("render --help shows settings options without alias clutter", async () => {
  const drawingPath = new URL(
    "drawings/stroke_drawing.ts",
    import.meta.url,
  ).pathname;
  const command = new Deno.Command(Deno.execPath(), {
    args: ["run", "--allow-all", drawingPath, "render", "--help"],
    cwd: new URL(".", import.meta.url).pathname,
  });
  const { code, stdout, stderr } = await command.output();
  const stdoutText = new TextDecoder().decode(stdout);
  const stderrText = new TextDecoder().decode(stderr);
  assertEquals(code, 0, `exit code nonzero. Error: ${stderrText}`);
  // The canonical plural option is listed.
  assertStringIncludes(stdoutText, "--settings.strokeWidth");
  // The aliases are hidden from help.
  assertEquals(stdoutText.includes("--setting."), false);
  assertEquals(stdoutText.includes("--s."), false);
});

Deno.test("render plain Record drawing without the Settings class", async () => {
  const drawingPath = new URL(
    "drawings/plain_record_drawing.ts",
    import.meta.url,
  ).pathname;
  const command = new Deno.Command(Deno.execPath(), {
    args: [
      "run",
      "--allow-all",
      drawingPath,
      "render",
      "--settings.filename=-",
      "--setting.strokeWidth=5",
    ],
    cwd: new URL(".", import.meta.url).pathname,
  });
  const { code, stdout, stderr } = await command.output();
  const stdoutText = new TextDecoder().decode(stdout);
  const stderrText = new TextDecoder().decode(stderr);
  assertEquals(code, 0, `exit code nonzero. Error: ${stderrText}`);
  // The drawing uses the plain record passed to Vormen, without Settings.
  assertStringIncludes(stdoutText, ">Vormen without Settings<");
  assertStringIncludes(stdoutText, 'stroke-width="5"');
});

Deno.test("render with a fixed filename backs up the previous run", async () => {
  const dir = await Deno.makeTempDir();
  const outfile = dir + "/flow.svg";
  const run = () =>
    new Deno.Command(Deno.execPath(), {
      args: [
        "run",
        "--allow-all",
        testDrawingPath,
        "render",
        "--settings.filename=" + outfile,
      ],
      cwd: new URL(".", import.meta.url).pathname,
    }).output();

  try {
    const first = await run();
    assertEquals(
      first.code,
      0,
      `first run failed: ${new TextDecoder().decode(first.stderr)}`,
    );
    const second = await run();
    assertEquals(
      second.code,
      0,
      `second run failed: ${new TextDecoder().decode(second.stderr)}`,
    );

    const names: string[] = [];
    for await (const entry of Deno.readDir(dir)) {
      names.push(entry.name);
    }
    assertEquals(names.includes("flow.svg"), true);
    const backups = names.filter((name) =>
      name.match(/^flow-\d{4}-\d{2}-\d{2}-\d{2}-\d{2}-\d{2}\.svg$/)
    );
    assertEquals(
      backups.length,
      1,
      `Expected exactly one timestamped backup, got ${names}`,
    );
    // The backup holds the first run's SVG, the target the second run's.
    assertStringIncludes(await Deno.readTextFile(dir + "/flow.svg"), "<svg");
    assertStringIncludes(
      await Deno.readTextFile(dir + "/" + backups[0]),
      "<svg",
    );
  } finally {
    await Deno.remove(dir, { recursive: true });
  }
});

Deno.test("render with backup=false overwrites without a backup", async () => {
  const dir = await Deno.makeTempDir();
  const outfile = dir + "/flow.svg";
  const run = () =>
    new Deno.Command(Deno.execPath(), {
      args: [
        "run",
        "--allow-all",
        testDrawingPath,
        "render",
        "--settings.filename=" + outfile,
        "--settings.backup=false",
      ],
      cwd: new URL(".", import.meta.url).pathname,
    }).output();

  try {
    assertEquals((await run()).code, 0);
    assertEquals((await run()).code, 0);
    const names: string[] = [];
    for await (const entry of Deno.readDir(dir)) {
      names.push(entry.name);
    }
    assertEquals(names, ["flow.svg"]);
  } finally {
    await Deno.remove(dir, { recursive: true });
  }
});

Deno.test("render interpolates settings into the filename template", async () => {
  const dir = await Deno.makeTempDir();
  const command = new Deno.Command(Deno.execPath(), {
    args: [
      "run",
      "--allow-all",
      testDrawingPath,
      "render",
      "--settings.filename=" + dir + "/out-${settings.color}.svg",
      "--setting.color=red",
    ],
    cwd: new URL(".", import.meta.url).pathname,
  });
  const { code, stderr } = await command.output();
  assertEquals(
    code,
    0,
    `exit code nonzero. Error: ${new TextDecoder().decode(stderr)}`,
  );
  const content = await Deno.readTextFile(dir + "/out-red.svg");
  assertStringIncludes(content, "<svg");
  await Deno.remove(dir, { recursive: true });
});

Deno.test("render fails loudly on an unknown filename variable", async () => {
  const dir = await Deno.makeTempDir();
  const command = new Deno.Command(Deno.execPath(), {
    args: [
      "run",
      "--allow-all",
      testDrawingPath,
      "render",
      "--settings.filename=" + dir + "/${bogus}.svg",
    ],
    cwd: new URL(".", import.meta.url).pathname,
  });
  const { code, stderr } = await command.output();
  const stderrText = new TextDecoder().decode(stderr);
  assertEquals(code !== 0, true, "Expected a nonzero exit code");
  assertStringIncludes(stderrText, "bogus");
  // No file was written.
  const names: string[] = [];
  for await (const entry of Deno.readDir(dir)) {
    names.push(entry.name);
  }
  assertEquals(names, []);
  await Deno.remove(dir, { recursive: true });
});
