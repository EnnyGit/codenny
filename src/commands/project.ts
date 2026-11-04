import { existsSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import type { Command } from "../command.js";
import { openInIde } from "../ide.js";
import { pickWithKeys } from "../pick.js";
import { Fail, git } from "../run.js";
import { cdAfterExit } from "../shell.js";

export const project: Command = {
  name: "project",
  aliases: ["p"],
  summary: "go to one of your projects, and open it in the IDE if you want",
  help: `ny project [filter] [--ide]

Lists every git project in projectsDir (two levels deep), most recently
committed first, with the branch it's on. Enter moves this terminal into the
project. ctrl-o does that too, and opens it in its own IDE window (or brings
that window forward if it's already open).
  ny project        pick a project
  ny project loupe  skip the list when only one project matches
  ny project --ide  always open it in the IDE too, like ctrl-o`,
  run(args, config) {
    const query = args.find((a) => !a.startsWith("--"));
    const root = config.projectsDir;
    if (!existsSync(root)) throw new Fail(`Can't find ${root}. Set "projectsDir" in ny config.`);

    const projects = findProjects(root, config.reviewDir).map((dir) => ({
      name: relative(root, dir).replaceAll("\\", "/"),
      time: Number(tryGit(["log", "-1", "--format=%ct"], dir) || 0),
      branch: tryGit(["branch", "--show-current"], dir) || "(detached)",
      age: tryGit(["log", "-1", "--format=%cr"], dir),
    }));
    projects.sort((a, b) => b.time - a.time);

    const w1 = Math.max(0, ...projects.map((p) => p.name.length));
    const w2 = Math.max(0, ...projects.map((p) => p.branch.length));
    const lines = projects.map(
      (p) => `${p.name.padEnd(w1)}  \x1b[36m${p.branch.padEnd(w2)}\x1b[0m  \x1b[2m${p.age}\x1b[0m`,
    );
    const picked = pickWithKeys(
      lines,
      { prompt: "project", query, selectOne: true, header: "Enter go there  ·  ctrl-o also open in the IDE  ·  Esc cancel" },
      ["ctrl-o"],
    );
    if (!picked) return;

    const dir = join(root, picked.word);
    if (args.includes("--ide") || picked.key === "ctrl-o") openInIde(dir, config);
    if (!cdAfterExit(dir)) console.log(`cd ${dir}   (ny does this for you; see ny init)`);
  },
};

// Folders one or two levels below root that hold a .git, skipping hidden
// folders, node_modules and the review folders.
function findProjects(root: string, reviewDir: string): string[] {
  const found: string[] = [];
  const walk = (dir: string, depth: number) => {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return; // no permission
    }
    for (const e of entries) {
      if (!e.isDirectory() || e.name.startsWith(".") || e.name === "node_modules") continue;
      const sub = join(dir, e.name);
      if (sub === reviewDir) continue;
      if (existsSync(join(sub, ".git"))) found.push(sub);
      else if (depth < 2) walk(sub, depth + 1);
    }
  };
  walk(root, 1);
  return found;
}

function tryGit(args: string[], cwd: string): string {
  try {
    return git(args, cwd);
  } catch {
    return "";
  }
}
