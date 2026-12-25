import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { readInputs } from '../skills/pretty-mermaid/scripts/inputs.mjs'

const source = 'flowchart TD\n A --> B'
const read = (...files) => readInputs({ files, resolved: { direction: 'TD' } })

function input(t, name, text) {
  const dir = mkdtempSync(join(tmpdir(), 'pretty-mermaid-input-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = join(dir, name)
  writeFileSync(file, text)
  return file
}

test('그림별로 한글을 감지하고 언어를 직접 지정해도 원문은 보존한다', t => {
  const english = input(t, '영문.mmd', source)
  const mixed = 'flowchart TD\n A[API 요청] --> B[OK]'.normalize('NFD')
  const korean = input(t, 'mixed.mmd', mixed)
  assert.deepEqual(read(english, korean).map(item => item.lang), ['en', 'ko'])
  const [item] = readInputs({ files: [korean], values: { lang: 'en' }, resolved: { direction: 'TD' } })
  assert.equal(item.lang, 'en')
  assert.equal(item.source, mixed)
})

test('NFC와 NFD 파일명은 같은 그림 ID를 만들고 입력 경로는 유지한다', t => {
  for (const form of ['NFC', 'NFD']) {
    const file = input(t, 'résumé.mmd'.normalize(form), source)
    const [item] = read(file)
    assert.equal(item.id, 'résumé')
    assert.equal(item.file, file)
  }
})

test('파일명에서 만든 ID만 정리하고 변환 후 중복과 잘못된 명시적 ID는 거부한다', t => {
  const file = input(t, 'résumé  v2.en.mmd'.normalize('NFD'), source)
  const [item] = read(file)
  assert.equal(item.id, 'résumé-v2-en')
  assert.equal(item.file, file)
  const other = input(t, 'résumé-v2-en.mmd', source)
  assert.throws(() => read(file, other), /Duplicate diagram ID: résumé-v2-en/)
  const explicit = input(t, 'release.en.mmd', '%% id: release.en\n' + source)
  assert.throws(() => read(explicit), /Invalid ID: release\.en/)
})

test('주석의 그림 ID만 NFC로 바꾸고 원문은 보존한다', t => {
  const text = '%% id: ' + 'résumé'.normalize('NFD') + '\n' + source
  const [item] = read(input(t, 'sample.mmd', text))
  assert.equal(item.id, 'résumé')
  assert.equal(item.source, text)
})

test('파일명과 주석에서 완성형과 자모로 쓴 같은 한글 ID를 중복으로 거부한다', t => {
  const first = input(t, '가.mmd', source)
  const second = input(t, 'second.mmd', '%% id: ' + '가'.normalize('NFD') + '\n' + source)
  assert.throws(() => read(first, second), /중복된 그림 ID: 가/)
})
