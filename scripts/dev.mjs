#!/usr/bin/env node
/**
 * `pnpm dev` / `npm run dev` — starts Next on the project's pinned port and opens the
 * browser once the server actually answers.
 *
 * Port 5185 is pinned (see ~/.cline/DEV_PORTS.md): never a framework default, so this
 * project can never collide with another one on this machine.
 *
 * Set NO_OPEN=1 (or CI=1) to suppress the browser — the Playwright suite does this so a
 * test run never hijacks the desktop.
 */
import { spawn } from 'node:child_process'
import path from 'node:path'

const PORT = 5185
const BASE = `http://localhost:${PORT}`
const NO_OPEN = process.env.NO_OPEN === '1' || process.env.CI === '1'

const nextBin = path.join(process.cwd(), 'node_modules', 'next', 'dist', 'bin', 'next')

const server = spawn(process.execPath, [nextBin, 'dev', '--turbopack', '-p', String(PORT)], {
  stdio: 'inherit'
})

server.on('exit', code => process.exit(code ?? 0))

async function waitForServer(attempts = 240) {
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(`${BASE}/login`)

      if (res.status < 500) return true
    } catch {
      // not up yet
    }

    await new Promise(resolve => setTimeout(resolve, 500))
  }

  return false
}

function openBrowser() {
  const command = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'start' : 'xdg-open'

  spawn(command, [BASE], { detached: true, stdio: 'ignore', shell: process.platform === 'win32' }).unref()
}

if (await waitForServer()) {
  console.log(`\n  Mercenta Partners portal is running at ${BASE}\n`)

  if (!NO_OPEN) openBrowser()
} else {
  console.warn(`\n  Server did not answer on ${BASE} — open it manually once it is ready.\n`)
}