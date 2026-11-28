# Equicord Updater

A small Bun/TypeScript CLI that keeps an Equicord source checkout and its user plugins up to date, builds Equicord when something changes, and injects it into Discord.

## Requirements

- [Bun](https://bun.sh/) — runs the updater
- [Git](https://git-scm.com/) — clones and updates Equicord and plugins
- [Node.js](https://nodejs.org/) and [pnpm](https://pnpm.io/) — required by the Equicord build and injection scripts
- Discord installed on the machine

Make sure `git` and `pnpm` are available in your PATH.

## Setup

Clone this repository and install its dependencies:

```bash
git clone https://github.com/clemla/equicord-updater.git
cd equicord-updater
bun install
```

Create your local configuration file from the example:

**Windows (PowerShell):**

```powershell
Copy-Item config.example.json config.json
```

**Linux / macOS:**

```bash
cp config.example.json config.json
```

Edit `config.json` to choose the plugins and Equicord repository you want to use.

## Configuration

```json
{
  "plugins": [
    "https://github.com/D3SOX/vc-notifyUserChanges",
    "https://github.com/clemla/platformSpoofer"
  ],
  "repository": "https://github.com/Equicord/Equicord"
}
```

| Property | Description |
| --- | --- |
| `plugins` | Git repository URLs for user plugins. Each repository is cloned into `Equicord/src/userplugins`. |
| `repository` | Equicord Git repository URL. Defaults to the official repository. |

The local checkout folder is automatically derived from the repository URL (for example, `https://github.com/Equicord/Equicord` uses `Equicord`). You do not need to configure it. The local `config.json` is ignored by Git, so your personal plugin list and settings are not committed.

## Usage

Run the automatic update:

```bash
bun run start
```

Or explicitly:

```bash
bun run main.ts --auto-update
```

The automatic workflow:

1. Clones Equicord if it is not installed; otherwise pulls fast-forward updates.
2. Pulls updates for existing Git repositories in `src/userplugins`.
3. Clones configured plugins that are missing.
4. If any repository changed, installs dependencies, builds Equicord, and injects it into Discord.
5. Starts Discord again after injection.

If everything is already up to date, it exits without rebuilding or reinjecting.

### CLI options

| Command | Description |
| --- | --- |
| `bun run start` | Automatic update (default). |
| `bun run main.ts --auto-update` | Same as the default automatic workflow. |
| `bun run main.ts --update` | Pull Equicord and plugin updates without building or injecting. |
| `bun run main.ts --inject` | Install dependencies and inject the current build. |
| `bun run main.ts --reset` | **Delete and reinstall** the Equicord checkout, then build and inject. |
| `bun run main.ts --no-restart` | Add to `--auto-update`, `--inject`, or `--reset` to avoid launching Discord. |
| `bun run main.ts --help` | Show help. |

You can also use the package shortcuts:

- `bun run update` — automatic update, build, and injection.
- `bun run check` — pull/check repositories only.

## Notes

- The updater uses `git pull --ff-only`. Local commits or diverging branches are not overwritten; Git will stop with an error instead.
- `--reset` deletes the configured Equicord folder before cloning it again. Back up any local changes in that folder first.
- Plugin repositories are cloned by their repository name. Use unique repository names in `plugins`.
- The updater does not modify or commit changes to this updater repository itself.
