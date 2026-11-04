// A program can't change its parent shell's folder, so the ny shell function
// (ny.sh) hands codenny a file to write a folder to, and cds there afterwards.
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const cdFileVar = "CODENNY_CD_FILE";

// Moves the terminal into dir once codenny exits. False when codenny wasn't
// started through the ny function, so the caller can say what to do instead.
export function cdAfterExit(dir: string): boolean {
  const file = process.env[cdFileVar];
  if (!file) return false;
  writeFileSync(file, dir.replaceAll("\\", "/"));
  return true;
}

// The line for ~/.zshrc or ~/.bashrc that loads the ny function.
export function loadLine(): string {
  const file = join(dirname(fileURLToPath(import.meta.url)), "..", "ny.sh");
  return `source "${file.replaceAll("\\", "/")}"`;
}
