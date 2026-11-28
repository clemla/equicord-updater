# Equicord Updater

A standalone CLI that keeps an Equicord source checkout and its user plugins up to date, builds Equicord when something changes, and injects it into Discord.

The updater is written in TypeScript, bundled with esbuild, and compiled into a native executable with a Node.js runtime. **Bun is not required.**

## Downloads

Download the archive matching your operating system and CPU architecture from [GitHub Releases](https://github.com/clemla/equicord-updater/releases).

Two packages are published for each platform:

| Package | What it contains | What you need to install |
| --- | --- | --- |
| `equicord-updater-<platform>` | Updater executable only (Node.js runtime is embedded). | Git, plus the Node.js and pnpm versions required by Equicord to build it. |
| `equicord-updater-full-<platform>` | Updater executable, Node.js 22, and pnpm. | Git only. |

Both packages include `config.example.json`. Extract the archive, copy it to `config.json`, and edit it before running the updater.

### Which package should I choose?

- **Minimal**: recommended if you want to use the exact Node.js and pnpm versions required by the current Equicord checkout. Install those versions yourself and make sure `node` and `pnpm` are available in your PATH.
- **Full**: convenient when you do not want to install Node.js or pnpm. It bundles Node.js 22 and pnpm, and uses them for Equicord's install/build/injection commands. Equicord may require a different toolchain in the future; if so, use the minimal package or update the bundled toolchain.

Git is required in both packages to clone and update Equicord and plugins. Discord must also be installed on the machine.

## Setup

1. Download and extract the package for your platform.
2. Copy `config.example.json` to `config.json`.
3. Edit `config.json` to choose your plugins and Equicord repository.
4. Open a terminal in the extracted folder and run the executable.

**Windows (PowerShell):**

```powershell
Copy-Item config.example.json config.json
.\equicord-updater.exe
```

**Linux / macOS:**

```bash
cp config.example.json config.json
chmod +x ./equicord-updater
./equicord-updater
```

On macOS, you may need to allow the downloaded executable in **System Settings → Privacy & Security** if Gatekeeper blocks it.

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

The local checkout folder is automatically derived from the repository URL (for example, `https://github.com/Equicord/Equicord` uses `Equicord`). You do not need to configure it. Keep `config.json` beside the executable; it contains your personal settings and should not be shared publicly.

## Usage

Running the executable without an option performs the automatic update:

```bash
./equicord-updater
```

### CLI options

| Option | Description |
| --- | --- |
| `--auto-update` | Check for updates, build and inject only when needed (default). |
| `--update` | Pull Equicord and plugin updates without building or injecting. |
| `--inject` | Inject the current build into Discord. |
| `--reset` | **Delete and reinstall** the Equicord checkout, then build and inject. |
| `--no-restart` | Add to `--auto-update`, `--inject`, or `--reset` to avoid launching Discord. |
| `--version` | Show the updater version and release channel. |
| `--help` | Show help. |

For example:

```bash
./equicord-updater --auto-update --no-restart
```

The automatic workflow:

1. Clones Equicord if it is not installed; otherwise pulls fast-forward updates.
2. Pulls updates for existing Git repositories in `src/userplugins`.
3. Clones configured plugins that are missing.
4. If any repository changed, installs dependencies, builds Equicord, and injects it into Discord.
5. Starts Discord again after injection, unless `--no-restart` is set.

If everything is already up to date, it exits without rebuilding or reinjecting.

## Release channels and updater updates

Every compiled executable contains its own version and channel:

- **Release** builds check the latest stable GitHub release.
- **Nightly** builds check the latest prerelease.

At startup, the updater checks whether a newer build exists in its own channel and prints a link to it. This check is informational: the updater does not replace its own executable automatically.

Nightly builds are prereleases and may be unstable. Stable releases use version tags such as `v1.2.0`.

## Building from source

You only need Node.js and npm to build the updater itself. Bun is not used.

```bash
npm install
npm run build
```

To package a local executable for the current machine, install the dependencies and use the `package` script. The official multi-platform archives are built by GitHub Actions.

## Publishing a release (maintainers)

Releases are **not** created on every commit. To publish one:

1. Open the repository's **Actions** tab.
2. Select **Build and release**.
3. Click **Run workflow**.
4. Choose `release` for a stable release and enter a version (for example `1.2.0`), or choose `nightly`.
5. Run the workflow. It builds Windows, Linux, and macOS executables and publishes both package variants.

The workflow is manual-only (`workflow_dispatch`); ordinary commits do not trigger a release build.

## Notes

- The updater uses `git pull --ff-only`. Local commits or diverging branches are not overwritten; Git will stop with an error instead.
- `--reset` deletes the configured Equicord folder before cloning it again. Back up any local changes in that folder first.
- Plugin repositories are cloned by their repository name. Use unique repository names in `plugins`.
- The updater does not modify or commit changes to this updater repository itself.
