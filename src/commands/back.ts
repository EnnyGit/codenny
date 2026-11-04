import type { Command } from "../command.js";
import { commonDir, inReviewFolder, projectFolder } from "../reviewFolder.js";
import { cdAfterExit } from "../shell.js";

export const back: Command = {
  name: "back",
  aliases: [],
  summary: "go from the review folder back to your own project",
  help: `ny back

Moves this terminal from the review folder back to your own project. The
review stays open: ny review shows it in the list, and picking it takes you
back there.`,
  run(_args, config) {
    const common = commonDir();
    if (!inReviewFolder(config)) return console.log("You're not in a review folder.");
    const project = projectFolder(common);
    if (!cdAfterExit(project)) console.log(`cd ${project}   (ny does this for you; see ny init)`);
  },
};
