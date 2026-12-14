import { existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { pickBranch } from "../branches.js";
import type { Command } from "../command.js";
import { openInIde } from "../ide.js";
import { originHost, pickPullRequest, pullRequestCommit } from "../pullRequests.js";
import {
  beingRemoved,
  clearOpenReview,
  commonDir,
  finishRemoving,
  inFolder,
  projectFolder,
  markRemoving,
  readOpenReview,
  reviewFolder,
  samePath,
  writeOpenReview,
} from "../reviewFolder.js";
import { confirm, Fail, git, gitLoud, gitOk, mainBranch } from "../run.js";
import { cdAfterExit } from "../shell.js";

// The pull request commit the review folder was set up from, to tell the
// pull request's changes apart from your own edits in that folder.
const reviewRef = "refs/codenny/review";

export const review: Command = {
  name: "review",
  aliases: ["r"],
  summary: "review a pull request in its own folder and IDE window",
  help: `ny review [filter]
ny review --branches [filter]
ny review --done

Lists the open pull requests waiting for your review and opens the one you
pick in its own IDE window, with its changes as uncommitted local changes:
the Commit window lists the files it touched and the editor marks every
changed line. Your terminal moves along, so you can run its code and tests
right away. Your own folder and its changes stay exactly as they are; ny back
takes you there.
The changes are the pull request's own, counted from where it split off the
branch it goes into, like Bitbucket and GitHub show them.
The list shows what's open in the review folder. Picking that one again takes
you back to it as it is, with your edits; if it has new commits, it updates.

Where the pull requests come from, going by origin:
  Bitbucket Data Center  cloned over HTTPS; uses the login and proxy git
                         already uses for the server, nothing to set up
  GitHub                 through gh (gh auth login once)
  anything else          the branch list, like --branches

The review folder, <reviewDir>/<project>, is a git worktree of your project:
  - it shares your project's .git, so it's no second clone, and a fetch in one
    is visible in the other
  - it has its own files, so your own folder and changes stay as they are
  - it isn't on a branch itself, so your own folder can still switch to the
    pull request's branch
  - there's one per project, reused for every review, so you install
    dependencies there once; git worktree list shows it
If you edited files in the review folder, it asks before throwing them away.
ny branch doesn't work there, because the folder stays on the pull request.

  --branches  pick any branch instead of a pull request
  --done      remove the review folder of the project you're in, asking first
              if you edited files there. If you're in it, you go to your own
              project. Your own folder, branches, other worktrees and other
              projects' review folders stay as they are. On Windows a folder
              that's still open in the IDE can't be deleted; the next
              ny review deletes what's left.
              Rarely needed: the next review reuses the folder anyway.`,
  async run(args, config) {
    const common = commonDir();
    const dir = reviewFolder(config, common);
    // What an earlier --done couldn't delete yet.
    if (beingRemoved(common) === dir && !finishRemoving(common, dir)) {
      throw new Fail(
        `${dir} is left over from ny review --done, and something still has it open:\n` +
          `probably its IDE window, or a terminal in it. Close those and try again.`,
      );
    }
    if (existsSync(dir)) checkIsReviewFolder(dir, common);

    if (args[0] === "--done") {
      if (!existsSync(dir)) return console.log(`No review folder at ${dir}`);
      if (!(await okToDiscard(dir))) return;
      const wasInside = inFolder(dir);
      process.chdir(projectFolder(common));
      markRemoving(common, dir);
      gitOk(["update-ref", "-d", reviewRef]);
      clearOpenReview(common);
      gitOk(["branch", "--delete", "--force", "review-base"]); // from older versions
      // On Windows git can't delete a folder that's open somewhere: it forgets
      // the worktree and leaves the folder, which finishRemoving then deletes.
      gitOk(["worktree", "remove", "--force", dir]);
      gitOk(["worktree", "prune"]);
      if (finishRemoving(common, dir)) {
        console.log(`Removed ${dir}`);
      } else {
        console.log(
          `Removed the review. Windows keeps the folder while something has it open (its IDE\n` +
            `window, or a terminal in it); the next ny review deletes what's left.`,
        );
      }
      if (wasInside) cdAfterExit(projectFolder(common));
      return;
    }

    const open = existsSync(dir) ? readOpenReview(common) : undefined;
    const query = args.find((a) => !a.startsWith("--"));
    const host = args.includes("--branches") ? undefined : originHost();
    let key: string, label: string, target: string, into: string;
    if (host) {
      const pr = await pickPullRequest(host, query, open);
      if (pr === null) {
        console.log("No open pull requests waiting for your review. ny review --branches picks any branch.");
        if (open) console.log(`Still in the review folder: ${open.label}\nin ${dir}`);
        return;
      }
      if (!pr) return;
      target = pullRequestCommit(pr);
      into = gitOk(["rev-parse", "--verify", "--quiet", `refs/remotes/origin/${pr.target}`])
        ? `origin/${pr.target}`
        : mainBranch();
      key = `#${pr.id}`;
      label = `#${pr.id} ${pr.title} (${pr.source} → ${pr.target})`;
    } else {
      const picked = pickBranch(query, open);
      if (!picked) return;
      // Prefer the server's version; fall back to a local-only branch.
      target = gitOk(["rev-parse", "--verify", "--quiet", `refs/remotes/origin/${picked}`])
        ? `origin/${picked}`
        : picked;
      into = mainBranch();
      key = label = picked;
    }

    // The open review with nothing new: just go back to it, edits and all.
    const commit = git(["rev-parse", target]);
    const again = open?.key === key;
    if (again && reviewedCommit() === commit) {
      console.log(`Back to ${label}`);
      console.log(`in ${dir}`);
      openInIde(dir, config);
      cdAfterExit(dir);
      return;
    }
    if (again) console.log(`${label} has new commits.`);

    let created = false;
    if (!existsSync(dir)) {
      mkdirSync(dirname(dir), { recursive: true });
      gitOk(["worktree", "prune"]); // forget a review folder that was deleted by hand
      gitLoud(["worktree", "add", "--quiet", "--detach", dir]);
      created = true;
    } else {
      if (!(await okToDiscard(dir))) return;
      gitLoud(["-C", dir, "reset", "--hard", "--quiet"]);
      gitLoud(["-C", dir, "clean", "-fd", "--quiet"]);
    }

    gitLoud(["-C", dir, "switch", "--quiet", "--detach", target]);
    git(["update-ref", reviewRef, commit]);
    gitOk(["branch", "--delete", "--force", "review-base"]); // from older versions

    // Step back to where the pull request split off, keeping its files:
    // everything it changed is now an uncommitted change.
    let base: string | undefined;
    try {
      base = git(["merge-base", into, target]);
    } catch {
      // No common history.
    }
    writeOpenReview(common, { key, label });
    console.log(`Reviewing ${label}`);
    console.log(`in ${dir}`);
    if (base) {
      gitLoud(["-C", dir, "reset", "--soft", "--quiet", base]);
      const stat = git(["-C", dir, "diff", "--cached", "--shortstat"]);
      console.log(stat ? `${stat}, shown as uncommitted changes in the IDE's Commit window.` : `No changes compared to ${into}.`);
    } else {
      console.log(`Can't find where it split off ${into}, so its changes aren't shown as local changes.`);
    }
    if (created) console.log("New review folder: install dependencies here once (for example: npm install).");

    openInIde(dir, config);
    cdAfterExit(dir);
  },
};

function reviewedCommit(): string | undefined {
  try {
    return git(["rev-parse", "--verify", "--quiet", reviewRef]);
  } catch {
    return undefined;
  }
}

// Refuses a folder that isn't this project's own review worktree, like the
// project itself or an unrelated folder with the same name, so ny review
// never resets anything but its review folder.
function checkIsReviewFolder(dir: string, common: string): void {
  let ok = false;
  try {
    const top = git(["-C", dir, "rev-parse", "--show-toplevel"]);
    const gitDir = git(["-C", dir, "rev-parse", "--absolute-git-dir"]);
    const itsCommon = git(["-C", dir, "rev-parse", "--path-format=absolute", "--git-common-dir"]);
    ok = samePath(top, dir) && samePath(itsCommon, common) && !samePath(gitDir, common);
  } catch {
    // Not in a git repo at all.
  }
  if (!ok) {
    throw new Fail(
      `${dir} already exists but isn't this project's review folder, so ny review leaves it alone.\n` +
        `If it's left over from an older ny review --done, close any IDE window on it and delete it.\n` +
        `Otherwise move it, or set another "reviewDir" in ny config.`,
    );
  }
}

// Files you changed in the review folder yourself, on top of the pull request.
function ownEdits(dir: string): string[] {
  const from = gitOk(["rev-parse", "--verify", "--quiet", reviewRef]) ? reviewRef : "HEAD";
  const changed = git(["-C", dir, "diff", "--name-only", from]);
  const added = git(["-C", dir, "ls-files", "--others", "--exclude-standard"]);
  return [...changed.split("\n"), ...added.split("\n")].filter(Boolean);
}

// True when the review folder has no edits of your own, or you agree to lose them.
async function okToDiscard(dir: string): Promise<boolean> {
  const edits = ownEdits(dir);
  if (edits.length === 0) return true;
  console.log(`You changed ${edits.length === 1 ? "this file" : `these ${edits.length} files`} in the review folder:`);
  edits.slice(0, 10).forEach((f) => console.log(`  ${f}`));
  if (edits.length > 10) console.log(`  and ${edits.length - 10} more`);
  if (await confirm("Throw them away?")) return true;
  console.log("Nothing changed.");
  return false;
}
