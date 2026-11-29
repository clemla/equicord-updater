# Equicord Updater

<p align="center">
  <img src="https://img.shields.io/badge/Equicord-Updater-7c3aed?style=for-the-badge" alt="Equicord Updater">
  <img src="https://img.shields.io/badge/Runtime-Bun-f9f1e1?style=for-the-badge&logo=bun&logoColor=000000" alt="Bun">
  <img src="https://img.shields.io/badge/Language-TypeScript-3178c6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/License-MIT-22c55e?style=for-the-badge" alt="MIT License">
</p>

A small CLI to update Equicord and its user plugins, then build and inject the changes into Discord.

It can also work with **Vencord** or another mod using the same repository and build structure.

## ✨ Requirements

- [Bun](https://bun.sh/) to run the updater.
- [Git](https://git-scm.com/) to clone and update repositories.
- [pnpm](https://pnpm.io/) to install, build and inject the mod.
- Discord installed on your computer.

## 🚀 Getting started

```bash
git clone https://github.com/clemla/equicord-updater.git
cd equicord-updater
copy config.example.json config.json
bun run start
```

> On Linux/macOS, use `cp config.example.json config.json` instead of `copy`.

Edit `config.json` to choose the mod repository and the plugins you want:

```json
{
  "repository": "https://github.com/Equicord/Equicord",
  "plugins": [
    "https://github.com/clemla/platformSpoofer"
  ]
}
```

- `repository`: Git URL of the mod source (defaults to Equicord).
- `plugins`: Git URLs of user plugins to install or update.

## ⚙️ Commands

| Command | Description |
| --- | --- |
| `bun run start` | Check for updates; build and inject if needed, then launch Discord. |
| `bun run update` | Check for updates and build/inject if needed, without launching Discord when nothing changed. |
| `bun run pull` | Pull source and plugin updates without building or injecting. |
| `bun run inject` | Inject the current checkout into Discord (installs dependencies first). |
| `bun run reset` | Delete and reinstall the source checkout, then build and inject. |
| `bun run help` | Show available CLI options. |

## 🕒 Automate updates on Windows

You can run the updater silently every time you sign in to Windows. It will launch Discord even when no updates are available.

1. Change the path below to where you cloned this repository.
2. Save it as `equicord-updater.vbs`.
3. Press `Win + R`, enter `shell:startup`, then put the VBS file in the folder that opens.

```vbscript
Set oShell = CreateObject("WScript.Shell")
oShell.CurrentDirectory = "C:\path\to\equicord-updater"
oShell.Run "bun run update --start", 0, False
```

The `0` hides the console window. The updater runs in the background after Windows startup.

### Other schedulers

- **Windows Task Scheduler**: create a task triggered at logon or on a schedule, and set **Start in** to `C:\path\to\equicord-updater`, then run `bun.exe` with arguments `run update --start`.
- **Linux / macOS cron**: add a scheduled command, for example:

```cron
0 */6 * * * cd /path/to/equicord-updater && /path/to/bun run update
```

## ⚠️ Notes

- Keep `config.json` in the updater project folder, alongside `package.json`.
- The updater checks its own GitHub repository on every run. If a newer version is pulled, it automatically restarts using the updated code before continuing.
- Updates use `git pull --ff-only`; local divergent changes will stop the update.
- `bun run reset` permanently deletes the configured source checkout before cloning it again.
- The updater needs access to the internet and the relevant Git repositories.
