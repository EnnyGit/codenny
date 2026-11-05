import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { banner } from "./banner.js";

const cli = fileURLToPath(new URL("./cli.js", import.meta.url));

test("banner is three lines that fit any terminal", () => {
  const lines = banner(false).split("\n");
  assert.equal(lines.length, 3);
  for (const line of lines) assert.ok(line.length <= 21, line);
});

test("banner has no escape codes without colour", () => {
  assert.doesNotMatch(banner(false), /\x1b/);
  assert.match(banner(true), /\x1b\[36m/);
});

test("ny leaves the banner out when its output isn't a terminal", () => {
  // A throwaway home, because ny writes its config there on first run.
  const home = mkdtempSync(join(tmpdir(), "codenny-"));
  const env = { ...process.env, HOME: home, USERPROFILE: home };
  const res = spawnSync(process.execPath, [cli, "--help"], { encoding: "utf8", env });
  assert.equal(res.status, 0);
  assert.match(res.stdout, /^Usage: ny/);
});
