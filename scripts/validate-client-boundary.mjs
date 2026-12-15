#!/usr/bin/env node
/**
 * CLIENT BOUNDARY GATE
 *
 * A server component must never call a plain FUNCTION exported from a "use client" module.
 * React allows importing a COMPONENT across that boundary, but calling a function throws at
 * RENDER time with:
 *
 *   "Attempted to call weeklyPoints() from the server but weeklyPoints is on the client"
 *
 * That throw does not fail typecheck or build, and an empty database hides it — which is
 * exactly how it reached /admin. This gate fails the build if it returns.
 *
 * Run: node scripts/validate-client-boundary.mjs
 */
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.join(process.cwd(), 'src')

if (!fs.existsSync(ROOT)) {
  console.error('CLIENT BOUNDARY GATE: FAILED — src/ not found, so nothing was checked.')
  process.exit(1)
}

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)

    if (entry.isDirectory()) walk(full, out)
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full)
  }

  return out
}

const files = walk(ROOT)
const source = new Map(files.map(file => [file, fs.readFileSync(file, 'utf8')]))

const clientModules = new Map()

for (const [file, text] of source) {
  if (!/^['"]use client['"]/.test(text)) continue

  const names = new Set()

  for (const match of text.matchAll(/export\s+(?:async\s+)?function\s+(\w+)/g)) names.add(match[1])
  for (const match of text.matchAll(/export\s+const\s+(\w+)/g)) names.add(match[1])

  clientModules.set(file, names)
}

let findings = 0

for (const [file, text] of source) {
  if (/^['"]use client['"]/.test(text)) continue

  for (const [client, names] of clientModules) {
    const specifier = `@/${path.relative(ROOT, client).replace(/\.(tsx?)$/, '')}`
    const relative = path.relative(path.dirname(file), client).replace(/\.(tsx?)$/, '')

    for (const candidate of [specifier, relative, `./${relative}`]) {
      const escaped = candidate.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const matches = [...text.matchAll(new RegExp(`from\\s+['"]${escaped}['"]`, 'g'))]

      if (matches.length === 0) continue

      const window = text.slice(Math.max(0, matches[0].index - 200), matches[0].index + 60)

      // Capitalised names are components (legal). Lower-case names are callables (the defect).
      const callables = [...names].filter(
        name => /^[a-z]/.test(name) && new RegExp(`\\b${name}\\b`).test(window)
      )

      if (callables.length > 0) {
        findings++
        console.error(
          `CLIENT BOUNDARY GATE: ${path.relative(ROOT, file)} calls ${callables.join(', ')} ` +
            `from client module ${path.relative(ROOT, client)}`
        )
      }
    }
  }
}

if (findings > 0) {
  console.error(`\nCLIENT BOUNDARY GATE: FAILED — ${findings} server->client function call(s).`)
  console.error('Move the function into a module with no directive (e.g. src/lib/data/).')
  process.exit(1)
}

console.log('CLIENT BOUNDARY GATE: PASS (no server component calls a function from a client module)')