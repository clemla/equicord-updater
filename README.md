# Equicord Updater

A CLI that updates an Equicord checkout and its user plugins, then builds and injects it into Discord. It can also be used with Vencord or another mod that follows the same repository/build structure.

## Downloads

Get the archive for your OS and architecture from [GitHub Releases](https://github.com/clemla/equicord-updater/releases).

| Package | Includes | Additional requirements |
| --- | --- | --- |
| Minimal | Updater + Git | Node.js and pnpm |
| Full | Updater + Git + Node.js 22 + pnpm | None |

Both packages include Git. Discord must be installed. **Building from source still requires Git, Node.js and npm.**

Extract the archive, copy `config.example.json` to `config.json`, edit it, then run the executable. Keep `config.json` beside it.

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

- `plugins`: Git URLs of user plugins.
- `repository`: mod source repository (defaults to Equicord).

## Usage

Run without arguments for the automatic update:

```bash
./equicord-updater
```

| Option | Action |
| --- | --- |
| `--auto-update` | Update, build and inject when changes are found (default). |
| `--update` | Pull source and plugin updates only. |
| `--inject` | Inject the current build. |
| `--reset` | Delete and reinstall the source checkout. |
| `--no-restart` | Do not relaunch Discord after injection. |
| `--version` | Show updater version/channel. |
| `--help` | Show help. |

The updater checks its own release channel at startup and prints a link if a newer build exists. It does not update itself automatically.

## Build from source

Requires Git, Node.js and npm:

```bash
npm install
npm run build
```

## Releases

Releases are manual: use **Actions → Build and release → Run workflow**, then choose `release` or `nightly`. No release is built on ordinary commits.

## Notes

- Updates use `git pull --ff-only`; divergent local changes stop the update.
- `--reset` deletes the configured checkout.
- The full package bundles Node.js 22; use Minimal if the mod requires a different Node.js/pnpm version.
