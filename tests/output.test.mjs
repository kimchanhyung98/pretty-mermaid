import assert from 'node:assert/strict'
import fs from 'node:fs'
import { syncBuiltinESMExports } from 'node:module'
import { join } from 'node:path'
import { test } from 'node:test'
import { cache, plan, publish } from '../skills/pretty-mermaid/scripts/runtime.mjs'

function workspace(t) {
  fs.mkdirSync(cache, { recursive: true })
  const root = fs.mkdtempSync(join(cache, 'publish-test-'))
  const out = join(root, 'out')
  const options = { files: [], values: { out }, resolved: { format: 'svg', theme: 'dark', grid: false } }
  const { manifest } = plan([], 'chrome', options)
  t.after(() => {
    fs.rmSync(root, { recursive: true, force: true })
    fs.rmSync(manifest, { force: true })
  })
  function batch(files, replace = false) {
    const items = Object.entries(files).map(([id, source]) => ({ id, source }))
    const settings = { ...options, values: { out, replace, lang: 'ko' } }
    const stage = fs.mkdtempSync(join(root, 'render-'))
    const { outputs } = plan(items, 'chrome', settings)
    for (const { id, source } of items) {
      if (outputs.has(id + '.svg')) fs.writeFileSync(join(stage, id + '.svg'), source)
    }
    return () => publish(items, 'chrome', settings, stage, outputs)
  }
  return { root, out, manifest, batch }
}

test('PNG만 준비하는 동안 다른 작업이 갱신한 HTML을 캡처용 파일로 덮어쓰지 않는다', async t => {
  const { root, out, manifest } = workspace(t)
  const options = { files: [], values: { out, replace: true }, resolved: { format: 'html,png', theme: 'dark' } }
  const items = [{ id: 'first', source: 'A' }, { id: 'second', source: 'B' }]
  const stage = fs.mkdtempSync(join(root, 'render-'))
  const initial = plan(items, 'chrome', options)
  for (const name of initial.outputs) fs.writeFileSync(join(stage, name), name)
  await publish(items, 'chrome', options, stage, initial.outputs)

  fs.unlinkSync(join(out, 'first.png'))
  const { outputs } = plan(items, 'chrome', options)
  assert.deepEqual([...outputs], ['first.png'])
  // 이름이 같은 임시 파일이 있어도 이번에 완성한 결과만 게시해야 한다.
  fs.writeFileSync(join(stage, 'index.html'), '캡처용')
  const index = join(out, 'index.html')
  fs.writeFileSync(index, '다른 작업의 뷰어')
  const prior = fs.readFileSync(manifest)
  await assert.rejects(publish(items, 'chrome', options, stage, outputs), /Output changed during rendering.*index\.html/)
  assert.equal(fs.readFileSync(index, 'utf8'), '다른 작업의 뷰어')
  assert.deepEqual(fs.readFileSync(manifest), prior)
  assert.deepEqual(fs.readdirSync(out).sort(), ['index.html', 'second.png'])
})

test('간트의 현재 시각 표시가 있는 그림과 이를 포함한 HTML만 다시 만든다', async t => {
  const { root, out } = workspace(t)
  const options = { files: [], values: { out, replace: true }, resolved: { format: 'html,png,svg', theme: 'dark' } }
  const items = [
    { id: 'live', diagram: 'gantt', source: 'gantt\n  Launch :2026-12-24, 6d' },
    { id: 'custom', diagram: 'gantt', source: 'gantt\n  todayMarker stroke:red\n  Launch :2026-12-24, 6d' },
    { id: 'fixed', diagram: 'gantt', source: 'gantt\n  todayMarker off\n  Launch :2026-12-24, 6d' },
    { id: 'flow', diagram: 'flowchart', source: 'flowchart TD\n  A --> B' },
  ]
  const stage = fs.mkdtempSync(join(root, 'render-'))
  const { outputs } = plan(items, 'chrome', options)
  for (const name of outputs) fs.writeFileSync(join(stage, name), name)
  await publish(items, 'chrome', options, stage, outputs)
  assert.deepEqual(plan(items, 'chrome', options).outputs,
    new Set(['index.html', 'live.png', 'live.svg', 'custom.png', 'custom.svg']))
})

test('같은 경로에 동시 게시하면 먼저 생성된 결과만 보존한다', async t => {
  const { out, batch } = workspace(t)
  const first = batch({ common: 'A' })
  const second = batch({ common: 'B' })
  const results = await Promise.allSettled([first(), second()])
  const succeeded = results.findIndex(r => r.status === 'fulfilled')
  assert.equal(results.filter(r => r.status === 'fulfilled').length, 1)
  assert.match(results[1 - succeeded].reason.message, /기존 파일/)
  assert.equal(fs.readFileSync(join(out, 'common.svg'), 'utf8'), ['A', 'B'][succeeded])
})

test('서로 다른 파일을 동시 게시해도 두 결과가 모두 캐시에 남는다', async t => {
  const { out, manifest, batch } = workspace(t)
  const first = batch({ a: 'A' })
  const second = batch({ b: 'B' })
  await Promise.all([first(), second()])
  assert.deepEqual(Object.keys(JSON.parse(fs.readFileSync(manifest))).sort(), ['a.svg', 'b.svg'])
  assert.deepEqual(fs.readdirSync(out).sort(), ['a.svg', 'b.svg'])
  assert.equal((await batch({ a: 'A', b: 'B' }, true)()).outputs.size, 0)
})

test('갱신 대상 중 하나가 디렉터리이면 기존 파일과 캐시를 보존하고 다시 시도할 수 있다', async t => {
  const { out, manifest, batch } = workspace(t)
  await batch({ first: '기존 결과' })()
  const original = fs.readFileSync(manifest)
  const update = batch({ first: '새 결과', second: '둘째' }, true)
  fs.mkdirSync(join(out, 'second.svg'))
  await assert.rejects(update, /일반 파일만 갱신/)
  assert.equal(fs.readFileSync(join(out, 'first.svg'), 'utf8'), '기존 결과')
  assert.deepEqual(fs.readFileSync(manifest), original)
  fs.rmdirSync(join(out, 'second.svg'))
  await update()
  assert.equal(fs.readFileSync(join(out, 'first.svg'), 'utf8'), '새 결과')
  assert.equal(fs.readFileSync(join(out, 'second.svg'), 'utf8'), '둘째')
})

test('출력 파일이나 캐시를 교체하다 실패하면 기존 파일과 권한을 보존하고 신규 파일을 지운다', async t => {
  const { out, manifest, batch } = workspace(t)
  await batch({ first: '기존 결과' })()
  const original = fs.readFileSync(manifest)
  const first = join(out, 'first.svg')
  const second = join(out, 'second.svg')
  fs.chmodSync(first, 0o600)
  const mode = fs.statSync(first).mode
  const update = batch({ first: '새 결과', second: '둘째' }, true)
  const rename = fs.renameSync
  for (const failAt of [second, manifest]) {
    const fault = t.mock.method(fs, 'renameSync', (from, to) => {
      if (to === failAt) throw Error('파일 이름 변경 실패')
      return rename(from, to)
    })
    syncBuiltinESMExports()
    try {
      await assert.rejects(update, /파일 이름 변경 실패/)
    } finally {
      fault.mock.restore()
      syncBuiltinESMExports()
    }
    assert.deepEqual(fs.readdirSync(out), ['first.svg'])
    assert.equal(fs.readFileSync(first, 'utf8'), '기존 결과')
    assert.equal(fs.statSync(first).mode, mode)
    assert.deepEqual(fs.readFileSync(manifest), original)
  }
  await update()
  assert.equal(fs.readFileSync(first, 'utf8'), '새 결과')
  assert.equal(fs.statSync(first).mode, mode)
  assert.equal(fs.readFileSync(second, 'utf8'), '둘째')
})
