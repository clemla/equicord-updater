import path from "node:path"
import fs from "node:fs"
import { execFile, spawn } from "node:child_process"
import { promisify } from "node:util"
import os from "node:os"

const isPackaged = Boolean((process as NodeJS.Process & { pkg?: unknown }).pkg)
const rootPath = isPackaged ? path.dirname(process.execPath) : path.dirname(path.resolve(process.argv[1] || process.cwd()))
const configPath = path.join(rootPath, "config.json")
const config = fs.existsSync(configPath)
	? JSON.parse(fs.readFileSync(configPath, "utf8")) as { plugins?: string[]; repository?: string }
	: {}
const plugins = config.plugins ?? []
const equicordRepository = config.repository || "https://github.com/Equicord/Equicord"

// Replaced by the manual release workflow before compiling.
declare const __UPDATER_VERSION__: string
declare const __UPDATER_CHANNEL__: "release" | "nightly"
const UPDATER_VERSION = typeof __UPDATER_VERSION__ === "undefined" ? "development" : __UPDATER_VERSION__
const UPDATER_CHANNEL = typeof __UPDATER_CHANNEL__ === "undefined" ? "nightly" : __UPDATER_CHANNEL__
const GITHUB_REPOSITORY = "clemla/equicord-updater"
const repositoryName = equicordRepository.replace(/\/+$/, "").split(/[/:]/).pop()?.replace(/\.git$/, "")
if (!repositoryName) throw new Error("Unable to determine the Equicord repository folder name.")

const equicordPath = path.resolve(rootPath, repositoryName)
const pluginPath = path.join(equicordPath, "src", "userplugins")

const run = promisify(execFile)

function gitEnvironment(): { command: string; env: NodeJS.ProcessEnv } {
	const bundledGit = path.join(rootPath, "git")
	const executableCandidates = process.platform === "win32"
		? [path.join(bundledGit, "Library", "bin", "git.exe"), path.join(bundledGit, "bin", "git.exe")]
		: [path.join(bundledGit, "bin", "git")]
	const executable = executableCandidates.find((candidate) => fs.existsSync(candidate))
	const bundledPaths = process.platform === "win32"
		? [
			path.join(bundledGit, "Library", "bin"),
			path.join(bundledGit, "Library", "usr", "bin"),
			path.join(bundledGit, "Scripts"),
			bundledGit,
		]
		: [path.join(bundledGit, "bin"), path.join(bundledGit, "lib")]

	return {
		command: executable || "git",
		env: {
			...process.env,
			PATH: [...bundledPaths, process.env.PATH ?? ""].filter(Boolean).join(path.delimiter),
			LD_LIBRARY_PATH: [path.join(bundledGit, "lib"), process.env.LD_LIBRARY_PATH ?? ""].filter(Boolean).join(path.delimiter),
			DYLD_LIBRARY_PATH: [path.join(bundledGit, "lib"), process.env.DYLD_LIBRARY_PATH ?? ""].filter(Boolean).join(path.delimiter),
			GIT_TERMINAL_PROMPT: "0",
		},
	}
}

async function git(cwd: string, ...args: string[]): Promise<string> {
	const { command, env } = gitEnvironment()
	const { stdout } = await run(command, args, { cwd, env, windowsHide: true })
	return stdout.trim()
}

function execute(command: string, args: string[], cwd: string, env: NodeJS.ProcessEnv = process.env): Promise<{ stdout: string; stderr: string }> {
	return new Promise((resolve, reject) => {
		const child = spawn(command, args, {
			cwd,
			env: { ...env },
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
			if (code === 0) return resolve({ stdout: stdout.trim(), stderr: stderr.trim() })

			const error = new Error(`${command} exited with code ${code}`) as Error & {
				stdout: string
				stderr: string
			}
			error.stdout = stdout.trim()
			error.stderr = stderr.trim()
			reject(error)
		})
	})
}

async function pullRepository(repositoryPath: string): Promise<boolean> {
	const before = await git(repositoryPath, "rev-parse", "HEAD")
	console.log(`Checking ${path.basename(repositoryPath)}...`)
	await git(repositoryPath, "pull", "--ff-only")
	const after = await git(repositoryPath, "rev-parse", "HEAD")
	return before !== after
}

async function cloneEquicord(): Promise<void> {
	console.log("Cloning Equicord...")
	fs.mkdirSync(path.dirname(equicordPath), { recursive: true })
	await git(path.dirname(equicordPath), "clone", equicordRepository, path.basename(equicordPath))
}

async function update(): Promise<boolean> {
	let changed = false

	if (!fs.existsSync(equicordPath)) {
		await cloneEquicord()
		changed = true
	} else {
		console.log("Checking Equicord updates...")
		changed = await pullRepository(equicordPath)
	}

	fs.mkdirSync(pluginPath, { recursive: true })
	console.log("Checking plugins...")

	const existingPlugins = fs.readdirSync(pluginPath, { withFileTypes: true })
		.filter((entry) => entry.isDirectory())
		.map((entry) => path.join(pluginPath, entry.name))
		.filter((plugin) => fs.existsSync(path.join(plugin, ".git")))

	for (const plugin of existingPlugins) {
		if (await pullRepository(plugin)) changed = true
	}

	for (const url of plugins ?? []) {
		const name = url.split("/").pop()?.replace(/\.git$/, "")
		if (!name) continue

		const destination = path.join(pluginPath, name)
		if (fs.existsSync(destination)) continue

		console.log(`Cloning plugin ${name}...`)
		await git(pluginPath, "clone", url, name)
		changed = true
	}

	return changed
}

async function runPnpm(args: string[]): Promise<{ stdout: string; stderr: string }> {
	const toolchainPath = path.join(rootPath, "toolchain")
	const bundledNode = path.join(toolchainPath, process.platform === "win32" ? "node.exe" : "node")
	const bundledPnpm = path.join(toolchainPath, "pnpm.cjs")
	if (fs.existsSync(bundledNode) && fs.existsSync(bundledPnpm)) {
		const { env: gitEnv } = gitEnvironment()
		const env = { ...gitEnv, PATH: toolchainPath + path.delimiter + (gitEnv.PATH ?? "") }
		return execute(bundledNode, [bundledPnpm, ...args], equicordPath, env)
	}
	return execute("pnpm", args, equicordPath)
}

async function installDependencies(): Promise<void> {
	console.log("Installing dependencies...")
	await runPnpm(["install", "--frozen-lockfile"])
}

async function build(): Promise<void> {
	console.log("Building Equicord...")
	await runPnpm(["build"])
}

async function inject(noRestart = false): Promise<void> {
	if (!fs.existsSync(equicordPath)) {
		throw new Error("Equicord is not installed. Run with --reset or --auto-update first.")
	}

	await installDependencies()
	console.log("Injecting Equicord into Discord...")
	const { stdout, stderr } = await runPnpm(["inject", "--branch", "auto"])

	if (noRestart) {
		console.log("Discord restart skipped.")
		return
	}

	let command: string
	let args: string[] = []

	switch (os.platform()) {
		case "win32": {
			const output = `${stdout}\n${stderr}`
			const installPath = output.match(/(?:Patching\s*)([\w:\\\/.-]+)/i)?.[1]
			const discordPath = installPath || process.env.LOCALAPPDATA
			if (!discordPath) throw new Error("Could not locate the Discord installation.")
			command = path.join(discordPath, "Update.exe")
			args = ["--processStart", "Discord.exe"]
			break
		}
		case "darwin":
			command = "open"
			args = ["-a", "Discord"]
			break
		case "linux":
			command = "discord"
			break
		default:
			throw new Error("Unsupported operating system.")
	}

	console.log("Starting Discord...")
	const child = spawn(command, args, { detached: true, stdio: "ignore", windowsHide: true })
	child.unref()
}

async function autoUpdate(noRestart = false): Promise<void> {
	const changed = await update()

	if (!changed) {
		console.log("Everything is already up to date. Nothing to do.")
		return
	}

	await installDependencies()
	await build()
	await inject(noRestart)
	console.log("Equicord and plugins successfully updated.")
}

async function reset(noRestart = false): Promise<void> {
	console.log("Removing the existing Equicord installation...")
	fs.rmSync(equicordPath, { recursive: true, force: true })

	await cloneEquicord()
	fs.mkdirSync(pluginPath, { recursive: true })

	for (const url of plugins ?? []) {
		const name = url.split("/").pop()?.replace(/\.git$/, "")
		if (name) await git(pluginPath, "clone", url, name)
	}

	await installDependencies()
	await build()
	await inject(noRestart)
}

async function checkUpdaterVersion(): Promise<void> {
	try {
		const endpoint = UPDATER_CHANNEL === "release"
			? `https://api.github.com/repos/${GITHUB_REPOSITORY}/releases/latest`
			: `https://api.github.com/repos/${GITHUB_REPOSITORY}/releases?per_page=30`
		const response = await fetch(endpoint, {
			headers: { Accept: "application/vnd.github+json", "User-Agent": "Equicord-Updater" },
		})
		if (!response.ok) throw new Error(`GitHub API returned HTTP ${response.status}`)
		const payload = await response.json() as any
		const latest = UPDATER_CHANNEL === "release" ? payload : payload.find((release: any) => release.prerelease)
		if (!latest?.tag_name) {
			console.log(`No ${UPDATER_CHANNEL} build has been published yet.`)
			return
		}
		console.log(`Updater: ${UPDATER_VERSION} (${UPDATER_CHANNEL})`)
		if (latest.tag_name !== UPDATER_VERSION) {
			console.log(`A newer ${UPDATER_CHANNEL} build may be available: ${latest.tag_name}`)
			console.log(latest.html_url)
		} else console.log("Updater is up to date.")
	} catch (error) {
		console.warn("Could not check updater updates:", error instanceof Error ? error.message : error)
	}
}

async function main(): Promise<void> {
	const args = new Set(process.argv.slice(2))
	const noRestart = args.has("--no-restart")

	if (args.has("--help") || args.has("-h")) {
		console.log("Equicord Updater")
		console.log("\nUsage: equicord-updater [option]")
		console.log("\nOptions:")
		console.log("  --auto-update  Check for updates, build and inject only when needed (default)")
		console.log("  --update       Pull Equicord and plugin updates without building or injecting")
		console.log("  --inject       Inject the current build into Discord")
		console.log("  --reset        Delete and reinstall Equicord, then inject")
		console.log("  --no-restart   Do not launch Discord after injection")
		console.log("  --version      Show updater version and release channel")
		console.log("  --help         Show this help")
		return
	}

	await checkUpdaterVersion()

	if (args.has("--version") || args.has("-v")) {
		console.log(`${UPDATER_VERSION} (${UPDATER_CHANNEL})`)
		return
	}

	if (args.has("--reset")) return await reset(noRestart)
	if (args.has("--inject")) return await inject(noRestart)
	if (args.has("--update")) {
		const changed = await update()
		console.log(changed ? "Updates downloaded." : "Everything is already up to date.")
		return
	}

	// Running without an option also performs the automatic update.
	await autoUpdate(noRestart)
}

main().catch((error: unknown) => {
	console.error("\nUpdater failed:")
	console.error(error instanceof Error ? error.message : error)
	process.exitCode = 1
})
