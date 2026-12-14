import assert from "node:assert/strict";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { beingRemoved, finishRemoving, markRemoving } from "./reviewFolder.js";

function setup() {
  const root = mkdtempSync(join(tmpdir(), "codenny-"));
  const common = join(root, ".git");
  const dir = join(root, "review", "project");
  mkdirSync(common);
  mkdirSync(join(dir, "src"), { recursive: true });
  writeFileSync(join(dir, "src", "a.ts"), "x");
  return { root, common, dir };
}

test("finishRemoving deletes the leftover folder and forgets it", () => {
  const { root, common, dir } = setup();
  markRemoving(common, dir);
  assert.equal(beingRemoved(common), dir);
  assert.equal(finishRemoving(common, dir), true);
  assert.equal(existsSync(dir), false);
  assert.equal(beingRemoved(common), undefined);
  rmSync(root, { recursive: true, force: true });
});

// A folder that can't be deleted stands in for one Windows keeps open.
const cantLock = process.platform === "win32" || process.getuid?.() === 0;
test("finishRemoving keeps the note while the folder can't be deleted", { skip: cantLock }, () => {
  const { root, common, dir } = setup();
  markRemoving(common, dir);
  chmodSync(join(dir, "src"), 0o555);
  assert.equal(finishRemoving(common, dir), false);
  assert.equal(beingRemoved(common), dir);
  chmodSync(join(dir, "src"), 0o755); // closed it
  assert.equal(finishRemoving(common, dir), true);
  assert.equal(beingRemoved(common), undefined);
  rmSync(root, { recursive: true, force: true });
});

test("nothing is being removed without the note", () => {
  const { root, common } = setup();
  assert.equal(beingRemoved(common), undefined);
  rmSync(root, { recursive: true, force: true });
});
