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
cp config.example.json config.json
bun run main.ts
```

Edit `config.json` to choose the mod repository and the plugins you want:

```json
{
  "repository": "https://github.com/Equicord/Equicord",
  "plugins": [
    "https://github.com/D3SOX/vc-notifyUserChanges",
    "https://github.com/clemla/platformSpoofer"
  ]
}
```

- `repository`: Git URL of the mod source (defaults to Equicord).
- `plugins`: Git URLs of user plugins to install or update.

## ⚙️ Commands

| Command | Description |
| --- | --- |
| `bun run main.ts` | Check for updates; build and inject only if something changed. |
| `bun run main.ts --auto-update` | Same as above. |
| `bun run main.ts --update` | Pull source and plugin updates without building or injecting. |
| `bun run main.ts --inject` | Inject the current checkout into Discord (installs dependencies first). |
| `bun run main.ts --reset` | Delete and reinstall the source checkout, then build and inject. |
| `--no-restart` | Add to a command to skip relaunching Discord. |
| `--help` | Show help. |

## 🕒 Automate updates on Windows

You can run the updater silently every time you sign in to Windows.

1. Change the path below to where you cloned this repository.
2. Save it as `equicord-updater.vbs`.
3. Press `Win + R`, enter `shell:startup`, then put the VBS file in the folder that opens.

```vbscript
Set oShell = CreateObject("WScript.Shell")
oShell.Run "bun ""E:\Bureau\Applis\Equicord\main.ts"" --auto-update", 0, False
```

The `0` hides the console window. The updater runs in the background after Windows startup.

### Other schedulers

- **Windows Task Scheduler**: create a task triggered at logon or on a schedule, and run `bun.exe` with arguments `"E:\Bureau\Applis\Equicord\main.ts" --auto-update`.
- **Linux / macOS cron**: add a scheduled command, for example:

```cron
0 */6 * * * /path/to/bun run /path/to/equicord-updater/main.ts --auto-update
```

## ⚠️ Notes

- Keep `config.json` beside `main.ts`.
- Updates use `git pull --ff-only`; local divergent changes will stop the update.
- `--reset` permanently deletes the configured source checkout before cloning it again.
- The updater needs access to the internet and the relevant Git repositories.
