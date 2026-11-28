import { plugins, folder_name, repository } from "./config.json"
import path from "node:path"
import fs from "node:fs"
import { execFile, spawn } from "node:child_process"
import { promisify } from "node:util"
import os from "node:os"

const equicordPath = path.resolve(__dirname, folder_name || "Equicord")
const pluginPath = path.resolve(equicordPath, "src", "userplugins")

// -----------------
// Utils
// -----------------

const run = promisify(execFile)
async function git(cwd: string, ...args: string[]): Promise<string> {
	const { stdout } = await run("git", args, {
		cwd,
		env: {
			...process.env,
			GIT_TERMINAL_PROMPT: "0",
		},
		windowsHide: true,
	})

	return stdout.trim()
}

function execute(command: string, args: string[], cwd: string): Promise<{ stdout: string; stderr: string }> {
	return new Promise((resolve, reject) => {
		const child = spawn(command, args, {
			cwd,
			env: { ...process.env },
			shell: process.platform === "win32",
			windowsHide: true,
			stdio: ["ignore", "pipe", "pipe"],
		})

		let stdout = ""
		let stderr = ""

		child.stdout.setEncoding("utf8")
		child.stderr.setEncoding("utf8")

		child.stdout.on("data", (data: string) => (stdout += data))
		child.stderr.on("data", (data: string) => (stderr += data))

		child.on("error", reject)
		child.on("close", (code) => {
			if (code === 0) {
				resolve({ stdout: stdout.trim(), stderr: stderr.trim() })
			} else {
				const error = new Error(`${command} exited with code ${code}`) as Error & {
					stdout: string
					stderr: string
				}

				error.stdout = stdout.trim()
				error.stderr = stderr.trim()

				reject(error)
			}
		})
	})
}

// -----------------
// Core
// -----------------

async function update(): Promise<void> {
	if (!fs.existsSync(equicordPath)) return await reset()

	console.log("Pulling Equicord updates")
	await git(equicordPath, "pull")

	fs.mkdirSync(pluginPath, { recursive: true })

	console.log("Updating plugins")
	// Update all existing Git repositories
	const existingPlugins = fs
		.readdirSync(pluginPath, { withFileTypes: true })
		.filter((entry) => entry.isDirectory())
		.map((entry) => path.join(pluginPath, entry.name))
		.filter((plugin) => fs.existsSync(path.join(plugin, ".git")))

	await Promise.all(existingPlugins.map((plugin) => git(plugin, "pull")))

	// Clone missing plugins
	await Promise.all(
		plugins.map(async (plugin) => {
			const name = plugin
				.split("/")
				.pop()!
				.replace(/\.git$/, "")
			const destination = path.join(pluginPath, name)

			if (!fs.existsSync(destination)) {
				await git(pluginPath, "clone", plugin)
			}
		}),
	)
}

async function inject(noRestart = false) {
	if (!fs.existsSync(equicordPath)) await reset()

	console.log("Installing dependenties")
	await execute("pnpm", ["install", "--frozen-lockfile"], equicordPath)

	console.log("Injecting")
	const { stdout, stderr } = await execute("pnpm", ["inject", "--branch", "auto"], equicordPath)
	if (!noRestart) {
		let command: string
		let args: string[] = []

		switch (os.platform()) {
			case "win32":
				command = path.join(stderr.match(/(?:Patching\s*)([\w:\\]+)./)?.[1] ?? "%LOCALAPPDATA%\\Discord", "Update.exe")
				args = ["--processStart", "Discord.exe"]
				break

			case "darwin":
				command = "open"
				args = ["-a", "Discord"]
				break

			case "linux":
				command = "discord"
				break

			default:
				throw new Error(`Couldn't restart discord`)
		}

		console.log("Starting Discord")
		const child = spawn(command, args, {
			detached: true,
			stdio: "ignore",
		})

		child.unref()
	}
}

async function reset(): Promise<void> {
	console.log("Deleting old install")
	fs.rmSync(equicordPath, { recursive: true, force: true })

	console.log("Cloning the repository")
	await git(path.resolve(equicordPath, ".."), "clone", repository || "https://github.com/Equicord/Equicord")

	console.log("Installing dependenties")
	await execute("pnpm", ["install", "--frozen-lockfile"], equicordPath)
	await update()
	console.log("Building from source")
	await execute("pnpm", ["build"], equicordPath)
	await inject()
}

// -----------------
// CLI
// -----------------

if (process.argv.includes("--help")) {
	console.warn("Must have pnpm installed !")
	console.log("Options:")
	console.log("  --help     Show this help message")
	console.log("  --reset    Reset the Equicord installation")
	console.log("  --update   Update the Equicord installation")
	console.log("  --inject   Inject the plugins into Discord")
	console.log("  --no-restart Do not restart Discord after injection")
} else {
	if (process.argv.includes("--reset")) await reset()
	if (process.argv.includes("--update")) await update()
	if (process.argv.includes("--inject")) await inject(process.argv.includes("--no-restart"))
}
