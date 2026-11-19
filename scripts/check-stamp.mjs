#!/usr/bin/env node
// scripts/check-stamp.mjs — Check verification stamp for pre-push hook

import { execSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

const stampPath = resolve('.git/.prepush-stamp')

if (!existsSync(stampPath)) {
  process.exit(1) // No stamp, run verification
}

try {
  const stamp = JSON.parse(readFileSync(stampPath, 'utf8'))
  const head = execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim()
  const status = execSync('git status --porcelain', { encoding: 'utf8' }).trim()
  const diff = execSync('git diff HEAD', { encoding: 'utf8' }).trim()
  const combined = `${head}\n${status}\n${diff}`
  const fingerprint = createHash('sha256').update(combined).digest('hex')
  
  const now = Date.now()
  if (stamp.fingerprint === fingerprint && (now - stamp.timestamp) < 900000) {
    console.log('⚡ [Pre-push] Tree already verified — skipping duplicate run.')
    process.exit(0) // Skip verification
  }
} catch {
  // Any error means we should run verification
}

process.exit(1) // Run verification