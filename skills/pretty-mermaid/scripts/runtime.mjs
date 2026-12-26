import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  accessSync, chmodSync, closeSync, constants, copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync,
  openSync, readFileSync, readdirSync, renameSync, rmSync, unlinkSync, writeFileSync,
} from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { translate } from '../assets/lang.mjs'

export const scripts = fileURLToPath(new URL('.', import.meta.url))
export const assets = join(scripts, '../assets')
export const cache = resolve('.temp/pretty-mermaid')
export const contextOptions = { offline: true, deviceScaleFactor: 2, locale: 'ko-KR' }
const digest = data => createHash('sha256').update(data).digest('hex')

// Cache dependencies in the working directory to keep the skill installation clean.
export function dependencies() {
  // Cover existing caches while preserving user-defined ignore rules.
  mkdirSync(cache, { recursive: true })
  try {
    writeFileSync(join(cache, '.gitignore'), '*\n', { flag: 'wx' })
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
  }
  const key = digest(readFileSync(join(scripts, 'package-lock.json'))).slice(0, 16)
  const dest = join(cache, process.platform + '-' + process.arch + '-' + key)
  if (!existsSync(dest)) {
    const stage = mkdtempSync(join(cache, 'install-'))
    try {
      for (const f of ['package.json', 'package-lock.json']) copyFileSync(join(scripts, f), join(stage, f))
      execFileSync('npm', ['ci', '--include=dev', '--ignore-scripts', '--no-fund', '--no-audit', '--prefer-offline'],
        { cwd: stage, stdio: 'inherit', shell: process.platform === 'win32' })
      if (!existsSync(dest)) renameSync(stage, dest)
    } finally {
      if (existsSync(stage)) rmSync(stage, { recursive: true })
    }
  }
  return {
    runtime: dest,
    require: createRequire(join(dest, 'package.json')),
    mermaidPath: join(dest, 'node_modules/mermaid/dist/mermaid.min.js'),
  }
}

export function launchBrowser(deps) {
  const { chromium } = deps.require('playwright-core')
  return chromium.launch(process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
}

// Include new themes and modules in the cache key automatically.
function rendererHash() {
  const hash = createHash('sha256')
  for (const dir of [scripts, assets]) {
    for (const file of readdirSync(dir, { recursive: true }).sort()) {
      if (/\.(?:mjs|jsx|css|html|json|txt)$/.test(file) && !file.includes('node_modules')) {
        hash.update(file).update(readFileSync(join(dir, file)))
      }
    }
  }
  return hash.digest('hex')
}

// Cache only hashes and write outputs to the requested directory.
export function plan(items, chrome, { files, values, resolved }) {
  const t = translate(values.lang ?? items[0]?.lang)
  const formats = new Set(resolved.format.split(','))
  const out = resolve(values.out)
  const fingerprint = digest(JSON.stringify([
    process.platform, process.arch, chrome, resolved.theme, resolved.grid, !!values.native,
    rendererHash(),
  ]))
  const manifest = join(cache, 'output-' + digest(out) + '.json')
  const previous = existsSync(manifest) ? JSON.parse(readFileSync(manifest, 'utf8')) : {}
  const outputs = new Set(), names = []
  function add(name, input, cacheable) {
    const path = join(out, name)
    names.push(path)
    if (files.some(f => resolve(f) === path)) throw Error(t('입력과 출력이 같습니다. ', 'Input and output paths match: ') + path)
    const key = digest(fingerprint + JSON.stringify(input))
    const prior = previous[name]
    const existing = lstatSync(path, { throwIfNoEntry: false })
    if (existing) {
      if (!values.replace) throw Error(t('기존 파일입니다. ' + path + ' (갱신 시 --replace)',
        'File already exists. Use --replace to update it: ' + path))
      if (!existing.isFile()) throw Error(t('일반 파일만 갱신할 수 있습니다. ', 'Only regular files can be replaced: ') + path)
      if (cacheable && prior?.key === key && prior.hash === digest(readFileSync(path))) return
    }
    outputs.add(name)
    previous[name] = { key }
  }
  const sources = items.map(({ id, source, lang }) => [id, source, lang])
  // Mermaid positions the Gantt marker at the current instant, even within the same day.
  const cacheable = items.map(({ diagram, source }) =>
    diagram !== 'gantt' || /^\s*todayMarker[ \t]+off\s*$/m.test(source))
  if (formats.has('html')) add('index.html', sources, cacheable.every(Boolean))
  for (const [i, pair] of sources.entries()) {
    for (const format of formats) if (format !== 'html') add(pair[0] + '.' + format, pair, cacheable[i])
  }
  return { names, outputs, manifest, entries: previous }
}

// Serialize publishing and recovery even when separate projects share an output directory.
async function lockOutput(directory, t) {
  const deadline = Date.now() + 10000
  for (;;) {
    try {
      mkdirSync(directory, { mode: 0o700 })
      return
    } catch (error) {
      if (error.code !== 'EEXIST') throw error
      if (Date.now() >= deadline) throw Error(t('출력 폴더의 게시 작업을 확인하고 다시 시도하세요. ',
        'Check for an active output transaction and retry: ') + directory)
      await delay(50)
    }
  }
}

export async function publish(items, chrome, options, stage, renderedOutputs) {
  const t = translate(options.values.lang ?? items[0]?.lang)
  const out = resolve(options.values.out)
  mkdirSync(out, { recursive: true })
  const transaction = join(out, '.pretty-mermaid-publish')
  await lockOutput(transaction, t)
  const committed = []
  let keepBackups = false
  try {
    // Recompute the plan with files and cache entries published during rendering.
    const result = plan(items, chrome, options)
    if (!result.outputs.size) return result
    const changes = []
    for (const name of result.outputs) {
      const source = join(stage, name)
      // A file that became necessary while waiting for the lock is missing from this render.
      if (!renderedOutputs.has(name) || !existsSync(source)) {
        throw Error(t('렌더링 중 출력 파일이 변경됐습니다. 다시 실행하세요. ',
          'Output changed during rendering. Run the command again: ') + name)
      }
      result.entries[name].hash = digest(readFileSync(source))
      const target = join(out, name)
      const backup = join(transaction, name + '.old')
      const prepared = join(transaction, name + '.new')
      const existing = options.values.replace && lstatSync(target, { throwIfNoEntry: false })
      copyFileSync(source, prepared)
      if (existing) {
        accessSync(target, constants.W_OK)
        copyFileSync(target, backup)
        chmodSync(prepared, existing.mode & 0o777)
      }
      changes.push({ target, backup, prepared, replace: !!existing })
    }
    const cacheFile = join(stage, 'cache.json')
    writeFileSync(cacheFile, JSON.stringify(result.entries))
    for (const change of changes) {
      if (!change.replace) {
        // Reserve new filenames before replacement and include empty reservations in rollback.
        const fd = openSync(change.target, 'wx', 0o600)
        committed.push(change)
        closeSync(fd)
      }
      renameSync(change.prepared, change.target)
      if (change.replace) committed.push(change)
    }
    renameSync(cacheFile, result.manifest)
    return result
  } catch (error) {
    const failures = []
    for (const change of committed.reverse()) {
      try {
        if (change.replace) renameSync(change.backup, change.target)
        else unlinkSync(change.target)
      } catch (failure) {
        failures.push(failure.message)
      }
    }
    if (failures.length) {
      keepBackups = true
      throw Error(error.message + t('\n복구 실패: ', '\nRecovery failed: ') + failures.join('\n') +
        t('\n백업 위치: ', '\nBackups: ') + transaction, { cause: error })
    }
    throw error
  } finally {
    if (!keepBackups) rmSync(transaction, { recursive: true })
  }
}
