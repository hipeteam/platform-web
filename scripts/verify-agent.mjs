#!/usr/bin/env node
// scripts/verify-agent.mjs — Fast verification for agent push (4-line output on success)

import { execSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { writeFileSync, readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

const isWindows = process.platform === 'win32'
const git = (cmd) => execSync(`git ${cmd}`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
const npm = (cmd) => execSync(`${isWindows ? 'npm.cmd' : 'npm'} ${cmd}`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })

function getFingerprint() {
  const head = git('rev-parse HEAD')
  const status = git('status --porcelain')
  const diff = git('diff HEAD')
  const combined = `${head}\n${status}\n${diff}`
  return createHash('sha256').update(combined).digest('hex')
}

function getStampPath() {
  return resolve('.git/.prepush-stamp')
}

function loadStamp() {
  const path = getStampPath()
  if (!existsSync(path)) return null
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch {
    return null
  }
}

function saveStamp(fingerprint) {
  writeFileSync(getStampPath(), JSON.stringify({ fingerprint, timestamp: Date.now() }), 'utf8')
}

function runStep(name, cmd) {
  const start = Date.now()
  try {
    npm(cmd)
    const elapsed = ((Date.now() - start) / 1000).toFixed(2)
    console.log(`[PASS] ${name} (${elapsed}s)`)
    return true
  } catch (e) {
    const elapsed = ((Date.now() - start) / 1000).toFixed(2)
    console.error(`[FAIL] ${name} (${elapsed}s)`)
    console.error(e.stdout?.toString() ?? '')
    console.error(e.stderr?.toString() ?? '')
    return false
  }
}

function checkDepsChanged() {
  try {
    const changed = git('diff --name-only HEAD~1..HEAD -- package.json package-lock.json')
    const worktree = git('diff --name-only HEAD -- package.json package-lock.json')
    return changed.includes('package.json') || changed.includes('package-lock.json') ||
           worktree.includes('package.json') || worktree.includes('package-lock.json')
  } catch {
    return true // if no history, assume changed
  }
}

async function main() {
  // Phase 1: check:deps (only if package*.json changed)
  if (checkDepsChanged()) {
    if (!runStep('check:deps', 'run check:deps')) process.exit(1)
  } else {
    console.log('[SKIP] check:deps (no package changes)')
  }

  // Phase 2: typecheck + lint (parallel)
  const startStatic = Date.now()
  let typecheckOk = false
  let lintOk = false

  // Run in parallel using child_process
  const { spawn } = await import('node:child_process')
  
  function runParallel(cmd) {
    return new Promise((resolve) => {
      const child = spawn(isWindows ? 'npm.cmd' : 'npm', ['run', cmd], { stdio: 'pipe', shell: isWindows })
      let stdout = ''
      let stderr = ''
      child.stdout.on('data', (d) => stdout += d)
      child.stderr.on('data', (d) => stderr += d)
      child.on('close', (code) => resolve({ code: code ?? 1, stdout, stderr }))
    })
  }

  const [typecheckRes, lintRes] = await Promise.all([
    runParallel('typecheck'),
    runParallel('lint'),
  ])

  const staticElapsed = ((Date.now() - startStatic) / 1000).toFixed(2)
  typecheckOk = typecheckRes.code === 0
  lintOk = lintRes.code === 0

  if (typecheckOk && lintOk) {
    console.log(`[PASS] typecheck + lint (${staticElapsed}s)`)
  } else {
    if (!typecheckOk) {
      console.error(`[FAIL] typecheck (${staticElapsed}s)`)
      console.error(typecheckRes.stdout)
      console.error(typecheckRes.stderr)
    }
    if (!lintOk) {
      console.error(`[FAIL] lint (${staticElapsed}s)`)
      console.error(lintRes.stdout)
      console.error(lintRes.stderr)
    }
    process.exit(1)
  }

  // Phase 3: vitest run --reporter=dot
  if (!runStep('vitest', 'test -- --run --reporter=dot')) process.exit(1)

  // Phase 4: vite build --logLevel error
  if (!runStep('vite build', 'run build -- --logLevel error')) process.exit(1)

  // All passed - save fingerprint
  saveStamp(getFingerprint())
  console.log('[PASS] All verification steps completed')
}

main()