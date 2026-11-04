# codenny

Everyday git shortcuts and your own scripts behind one command: `ny`.
Works on macOS (zsh) and Windows (Git Bash).

```
ny               list all commands and scripts
ny branch   (b)  switch branch, and see where each one stands
ny review   (r)  review a pull request in its own folder and IDE window
ny back          go from the review folder back to your own project
ny project  (p)  go to one of your projects, and open it in the IDE if you want
ny clean    (c)  delete local branches that are merged and gone from the server
ny workflow (w)  how the commands fit into a normal day
ny <command> --help
```

## Install

Needs Node 20+, git and [fzf](https://github.com/junegunn/fzf)
(`brew install fzf` or `winget install junegunn.fzf`). For `ny review` on
GitHub repos also [gh](https://cli.github.com), logged in with `gh auth login`.

```bash
git clone https://github.com/EnnyGit/codenny.git
cd codenny
npm install
npm run build
```

Add `ny` to your shell, then open a new terminal. On macOS use `~/.zshrc`:

```bash
node dist/cli.js init >> ~/.bashrc
```

Update with `git pull && npm install && npm run build`.

## Settings

`ny config` shows your settings file, `~/.config/codenny/config.json`. Edit it
to match your machine:

| Setting | |
|---|---|
| `projectsDir` | folder your projects are in |
| `reviewDir` | where `ny review` puts review folders |
| `ide` | macOS: app name, like `"IntelliJ IDEA"`. Windows: a command, like `idea64` |
| `scriptsDir` | your own scripts |

On Windows both `D:/code` and `/d/code` work.

## Your own scripts

Put `name.sh` in your `scriptsDir` and run it as `ny name`. The first comment
line shows up in `ny` as its description. Scripts always run with bash, so the
same script works on macOS and in Git Bash.

```bash
#!/usr/bin/env bash
# Restart the local Docker stack from scratch
docker compose down -v && docker compose up -d
```

Scripts in this repo's `scripts/` folder are available to everyone. To move
the terminal somewhere afterwards, write the folder to `$CODENNY_CD_FILE`.

## Adding a command

Each command is a file in `src/commands/`, listed in `src/cli.ts`.
`npm run dev` rebuilds on save, `npm test` runs the tests.
