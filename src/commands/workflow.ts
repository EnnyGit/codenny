import type { Command } from "../command.js";

const bold = (s: string) => `\x1b[1m${s}\x1b[0m`;
const cmd = (s: string) => `\x1b[36m${s}\x1b[0m`;
const dim = (s: string) => `\x1b[2m${s}\x1b[0m`;

const guide = `${bold("Starting the day")}
  ${cmd("ny p")}            go to the project you're working on
                  ${dim("in the list, ctrl-o also opens it in the IDE")}
  ${cmd("ny b")}            see where every branch stands, and switch
                  ${dim("pull 3 means the server has new commits: git pull")}

${bold("Working on something")}
  ${cmd("git switch -c x")} start a branch as usual
  ${cmd("ny b")}            hop between your branches; push 2 means unpushed work

${bold("Reviewing a pull request")}
  ${cmd("ny r")}            pick from the pull requests waiting for your review; it
                  opens in its own IDE window with its changes as uncommitted
                  changes, and your terminal moves along, so you can run its
                  tests right away. ${dim("ny r --branches picks any branch instead")}
                  ${dim("Commit window: the changed files. Editor gutter: the changed lines.")}
                  ${dim("Tip: make a changelist \"Reviewed\" and move files there (F6) as you go")}
  ${cmd("ny back")}         back to your own project; the review stays open
  ${cmd("ny r")}            next review, or pick the one marked open to return to it
  ${cmd("ny r --done")}     remove the review folder when you're done for a while

${bold("After pull requests are merged")}
  ${cmd("ny c")}            delete local branches that are merged and gone from the server
                  ${dim("it asks first, and keeps anything with unmerged commits")}

${bold("Your own shortcuts")}
  ${cmd("ny")}              everything you can run, including your scripts
  ${cmd("ny config")}       where your scripts folder is; any name.sh there is ny name
  ${cmd("ny <command> --help")}   the details of one command`;

export const workflow: Command = {
  name: "workflow",
  aliases: ["w"],
  summary: "how the commands fit into a normal day",
  help: "ny workflow\n\nShows how the commands fit into a normal day.",
  run() {
    console.log(guide);
  },
};
