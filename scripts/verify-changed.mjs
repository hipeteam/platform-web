import { execSync, spawn } from 'node:child_process'
import { existsSync, readdirSync } from 'node:fs'
import path from 'node:path'

const isWindows = process.platform === 'win32'
const bin = (name) => path.join('node_modules', '.bin', isWindows ? `${name}.cmd` : name)

function getChangedFiles() {
  const files = new Set()
  const commands = [
    'git diff --name-only --diff-filter=ACMRTUXB HEAD',
    'git ls-files --others --exclude-standard',
  ]
  for (const cmd of commands) {
    try {
      const out = execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
      for (const line of out.split(/\r?\n/)) {
        const trimmed = line.trim()
        if (trimmed) files.add(trimmed.replace(/\\/g, '/'))
      }
    } catch {
      // Ignore if not in a git repo or HEAD missing
    }
  }
  return Array.from(files)
}

function runAsync(command, args, env = process.env) {
  return new Promise((resolve) => {
    const start = Date.now()
    const child = spawn(command, args, {
      stdio: 'inherit',
      shell: isWindows,
      env,
    })
    child.on('close', (code) => {
      resolve({ code: code ?? 1, ms: Date.now() - start })
    })
  })
}

function findTestsInDir(dir) {
  const found = []
  if (!existsSync(dir)) return found
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name).replace(/\\/g, '/')
    if (entry.isDirectory()) {
      found.push(...findTestsInDir(full))
    } else if (/\.test\.(ts|tsx)$/.test(entry.name)) {
      found.push(full)
    }
  }
  return found
}

function pickVitestTargets(changedFiles, scopeArg) {
  if (scopeArg) {
    const targets = new Set()
    for (const seg of scopeArg.split(',').map((s) => s.trim()).filter(Boolean)) {
      for (const t of findTestsInDir(`src/features/${seg}`)) targets.add(t)
    }
    return Array.from(targets)
  }

  const targets = new Set()
  for (const file of changedFiles) {
    if (/\.test\.(ts|tsx)$/.test(file) && existsSync(file)) {
      targets.add(file)
      continue
    }
    const featureMatch = file.match(/^src\/features\/([^/]+)\//)
    if (featureMatch) {
      for (const t of findTestsInDir(`src/features/${featureMatch[1]}`)) {
        targets.add(t)
      }
      continue
    }
    if (file.startsWith('src/services/') || file.startsWith('src/lib/')) {
      const dir = path.dirname(file)
      for (const t of findTestsInDir(dir)) targets.add(t)
    }
  }
  return Array.from(targets)
}

function pickPlaywrightSpecs(changedFiles) {
  const specs = new Set()
  for (const file of changedFiles) {
    if (file.startsWith('tests/playwright/') && file.endsWith('.spec.ts')) {
      specs.add(file)
    } else if (
      file.startsWith('src/features/admin/') ||
      file.startsWith('src/features/agentflow/') ||
      file.startsWith('src/features/ai-hub/')
    ) {
      specs.add('tests/playwright/admin-smoke.spec.ts')
    } else if (file.startsWith('src/features/anima-arena/')) {
      specs.add('tests/playwright/anima-arena.spec.ts')
    } else if (file.startsWith('src/features/bonkimals/')) {
      specs.add('tests/playwright/bonkimals.spec.ts')
    } else if (file.startsWith('src/features/faction-survival')) {
      specs.add('tests/playwright/faction-survival-realtime.spec.ts')
    } else if (file.startsWith('src/pages/TableSchemaPage')) {
      specs.add('tests/playwright/table-schema.spec.ts')
    } else if (file.startsWith('src/components/auth/')) {
      specs.add('tests/playwright/auth-login.spec.ts')
    }
  }
  return Array.from(specs).filter((s) => existsSync(s))
}

async function main() {
  const args = process.argv.slice(2)
  const runE2e = args.includes('--e2e')
  const scopeFlag = args.find((a) => a.startsWith('--scope='))
  const scopeArg = scopeFlag ? scopeFlag.slice('--scope='.length) : ''

  const changedFiles = getChangedFiles()
  const filteredFiles = scopeArg
    ? changedFiles.filter((f) =>
        scopeArg.split(',').some((s) => f.includes(`/features/${s.trim()}/`) || f.includes(`/${s.trim()}`)),
      )
    : changedFiles

  const changedTs = filteredFiles.filter(
    (f) => f.startsWith('src/') && (f.endsWith('.ts') || f.endsWith('.tsx')),
  )

  if (filteredFiles.length === 0 && !scopeArg) {
    console.log('Không phát hiện file thay đổi. Bỏ qua kiểm tra.')
    return
  }

  console.log(`Phát hiện ${filteredFiles.length} file thay đổi (${changedTs.length} file TS/TSX trong src/).`)

  if (changedFiles.includes('package.json') || changedFiles.includes('package-lock.json')) {
    const npmCmd = isWindows ? 'npm.cmd' : 'npm'
    const depsRes = await runAsync(npmCmd, ['ci', '--dry-run', '--prefer-offline', '--ignore-scripts', '--no-audit', '--no-fund'])
    console.log(`[${depsRes.code === 0 ? 'PASS' : 'FAIL'}] npm ci --dry-run (${(depsRes.ms / 1000).toFixed(2)}s)`)
    if (depsRes.code !== 0) {
      process.exitCode = 1
      return
    }
  }

  // Bước 1: Chạy song song ESLint (file đổi) + tsc --noEmit
  const staticTasks = []
  if (changedTs.length > 0) {
    staticTasks.push(
      runAsync(bin('eslint'), ['--cache', ...changedTs]).then((r) => ({
        name: 'eslint (changed)',
        ...r,
      })),
    )
  }
  staticTasks.push(
    runAsync(bin('tsc'), ['--noEmit']).then((r) => ({
      name: 'tsc --noEmit',
      ...r,
    })),
  )

  const staticResults = await Promise.all(staticTasks)
  for (const r of staticResults) {
    console.log(`[${r.code === 0 ? 'PASS' : 'FAIL'}] ${r.name} (${(r.ms / 1000).toFixed(2)}s)`)
  }
  if (staticResults.some((r) => r.code !== 0)) {
    process.exitCode = 1
    return
  }

  // Bước 2: Chỉ chạy Vitest cho các file test thuộc vùng thay đổi (tránh --changed chạy lại cả 63 file khi package.json/config đổi)
  const testTargets = pickVitestTargets(filteredFiles, scopeArg)
  if (testTargets.length > 0) {
    const testRes = await runAsync(bin('vitest'), ['run', ...testTargets])
    console.log(`[${testRes.code === 0 ? 'PASS' : 'FAIL'}] vitest (${testTargets.length} files) (${(testRes.ms / 1000).toFixed(2)}s)`)
    if (testRes.code !== 0) {
      process.exitCode = 1
      return
    }
  } else {
    console.log('[SKIP] Không có unit test nào khớp vùng thay đổi.')
  }

  if (runE2e) {
    const specs = pickPlaywrightSpecs(filteredFiles)
    if (specs.length === 0) {
      console.log('[SKIP] Không có spec Playwright nào tương ứng với vùng thay đổi.')
      return
    }
    const buildRes = await runAsync(bin('vite'), ['build'])
    console.log(`[${buildRes.code === 0 ? 'PASS' : 'FAIL'}] vite build (${(buildRes.ms / 1000).toFixed(2)}s)`)
    if (buildRes.code !== 0) {
      process.exitCode = 1
      return
    }
    const pwRes = await runAsync(
      bin('playwright'),
      ['test', ...specs, '--project=chromium'],
      { ...process.env, PW_PREVIEW: '1' },
    )
    console.log(`[${pwRes.code === 0 ? 'PASS' : 'FAIL'}] playwright (${specs.join(', ')}) (${(pwRes.ms / 1000).toFixed(2)}s)`)
    if (pwRes.code !== 0) {
      process.exitCode = 1
    }
  }
}

main()
