// Where ny review keeps a pull request: one folder per project, a git worktree
// of it, and a note in the project's .git about what's open there.
import { existsSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import type { Config } from "./config.js";
import { Fail, git } from "./run.js";

export interface OpenReview {
  key: string; // #12 for a pull request, or a branch name
  label: string; // for showing it
}

// The project's .git, the same from the project and from its review folder.
export function commonDir(): string {
  try {
    return git(["rev-parse", "--path-format=absolute", "--git-common-dir"]);
  } catch {
    throw new Fail("not a git repo");
  }
}

export const projectFolder = (common: string) => common.replace(/[\\/]\.git$/, "");

export const reviewFolder = (config: Config, common: string) =>
  join(config.reviewDir, basename(projectFolder(common)));

export function samePath(a: string, b: string): boolean {
  const norm = (p: string) => {
    const real = realpathSync.native(resolve(p));
    return process.platform === "win32" ? real.toLowerCase() : real;
  };
  return norm(a) === norm(b);
}

// Whether the current folder is inside dir, which has to be a git worktree.
export function inFolder(dir: string): boolean {
  try {
    return samePath(git(["rev-parse", "--show-toplevel"]), dir);
  } catch {
    return false;
  }
}

export function inReviewFolder(config: Config): boolean {
  try {
    const dir = reviewFolder(config, commonDir());
    return existsSync(dir) && inFolder(dir);
  } catch {
    return false;
  }
}

const noteFile = (common: string) => join(common, "codenny-review.json");

export function readOpenReview(common: string): OpenReview | undefined {
  try {
    return JSON.parse(readFileSync(noteFile(common), "utf8"));
  } catch {
    return undefined;
  }
}

export function writeOpenReview(common: string, open: OpenReview): void {
  writeFileSync(noteFile(common), JSON.stringify(open) + "\n");
}

export function clearOpenReview(common: string): void {
  rmSync(noteFile(common), { force: true });
}

// ny review --done notes the folder it removes until it's fully gone. On
// Windows a folder that the IDE or a terminal has open can't be deleted, and
// git then forgets the worktree but leaves the folder; the note tells the next
// ny review that what's left is its own, so it can finish the job.
const removingFile = (common: string) => join(common, "codenny-review-removing");

export function markRemoving(common: string, dir: string): void {
  writeFileSync(removingFile(common), dir + "\n");
}

export function beingRemoved(common: string): string | undefined {
  try {
    return readFileSync(removingFile(common), "utf8").trim() || undefined;
  } catch {
    return undefined;
  }
}

// Deletes what's left of a review folder ny review was removing. True when it's
// gone; false while something still has it open.
export function finishRemoving(common: string, dir: string): boolean {
  try {
    rmSync(dir, { recursive: true, force: true });
  } catch {
    // Still in use; existsSync below says so.
  }
  if (existsSync(dir)) return false;
  rmSync(removingFile(common), { force: true });
  return true;
}
