import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { readCatalog, readSamples } from '../guide/catalog.mjs'
import { readInputs } from '../skills/pretty-mermaid/scripts/inputs.mjs'
import { dependencies } from '../skills/pretty-mermaid/scripts/runtime.mjs'
import { themes } from '../skills/pretty-mermaid/assets/themes/index.mjs'
import { role } from '../skills/pretty-mermaid/assets/themes/roles.mjs'
import { guide } from '../skills/pretty-mermaid/assets/viewer/guide-data.mjs'

const marked = dependencies().require('marked')
const catalog = source => readCatalog(source, marked, 'ko')
const heading = '## 분류\n\n### [흐름도 · 테스트](#sample)\n\n'
const code = '```mermaid\nflowchart LR\n    A --> B\n```\n'

test('주석이 없는 그림도 링크의 ID와 원문의 방향을 유지한다', () => {
  const [example] = catalog(heading + code)
  assert.equal(example.id, 'sample')
  assert.equal(example.group, '분류')
  assert.equal(example.label, '흐름도')
  assert.equal(example.direction, 'LR')
})

test('링크와 원문에서 같은 한글 ID를 다르게 조합해도 같은 그림을 가리킨다', () => {
  const title = heading.replace('sample', '가'.normalize('NFD'))
  const [example] = catalog(title + code.replace('A --> B', '%% id: 가\n    A --> B'))
  assert.equal(example.id, '가')
})

test('제목이나 그림이 없거나 주소가 충돌하는 예제는 거부한다', () => {
  assert.throws(() => catalog(code), /짝지어/)
  assert.throws(() => catalog(heading), /그림이 없는/)
  assert.throws(() => catalog(heading + code + code), /짝지어/)
  assert.throws(() => catalog(heading.replace('sample', 'guide-1') + code), /주소/)
  assert.throws(() => catalog((heading + code).repeat(2)), /중복된/)
  assert.throws(() => catalog(heading + code.replace('A --> B', '%% id: other')), /ID가 다릅니다/)
})

test('영어 예제와 디자인 가이드에는 한글이 없고 한국어와 같은 순서로 이어진다', () => {
  const samples = readSamples(marked)
  assert.equal(samples[0].lang, 'en')
  assert.equal(samples[0].file, 'guide/samples.md')
  assert.throws(() => readCatalog(code, marked), /Pair each example/)
  const [ko, en] = ['ko', 'en'].map(lang => samples.filter(sample => sample.lang === lang))
  assert.deepEqual(en.map(({ id }) => id), ko.map(({ id }) => id))
  assert.equal(guide.en.length, guide.ko.length)
  for (const { group, title, source, note } of [...en, ...guide.en]) {
    assert.doesNotMatch([group, title, source, note].join('\n'), /[ㄱ-ㅎㅏ-ㅣ가-힣]/, title)
  }
})

test('디자인 가이드의 영어 역할은 한국어 역할과 같은 색과 아이콘을 쓴다', () => {
  const roles = lang => guide[lang].flatMap(({ source }) =>
    Array.from(source.matchAll(/\["([^"|]+) \|/g), ([, name]) => name.trim()).filter(Boolean))
  const [ko, en] = [roles('ko'), roles('en')]
  assert.ok(ko.length > 18)
  assert.equal(en.length, ko.length)
  for (const theme of Object.values(themes)) ko.forEach((name, i) => {
    const [a, b] = [name, en[i]].map(name => role({ role: name }, theme))
    assert.equal(b.color, a.color, name + ' / ' + en[i])
    if (a.kind !== 'custom') assert.equal(b.kind, a.kind)
  })
})

test('스킬에 포함된 예제 원문은 각 언어로 인식된다', () => {
  const files = ['example.mmd', 'example.ko.mmd'].map(name =>
    fileURLToPath(new URL('../skills/pretty-mermaid/assets/' + name, import.meta.url)))
  const inputs = readInputs({ files, resolved: { direction: 'TD' } })
  assert.deepEqual(inputs.map(input => input.lang), ['en', 'ko'])
})

for (const [lang, file, other, imagesPath, source] of [
  ['en', 'README.md', 'README.ko.md', 'images/', 'guide/samples.md'],
  ['ko', 'README.ko.md', 'README.md', 'images/ko/', 'guide/samples.ko.md'],
]) {
  const samples = readSamples(marked).filter(sample => sample.lang === lang)
  test(source + '의 가이드 링크가 원문 언어와 그림 ID를 유지한다', () => {
    const base = 'https://mermaid.chanhyung.kim/'
    const markdown = readFileSync(new URL('../' + source, import.meta.url), 'utf8')
    const links = []
    marked.walkTokens(marked.lexer(markdown), token => {
      if (token.type === 'link' && token.href.startsWith(base)) links.push(token.href)
    })
    const url = base + '?lang=' + lang
    assert.deepEqual(links, [url, url + '#guide', ...samples.map(({ id }) => url + '#' + id)])
  })

  test(file + ' 상단에서 언어를 전환하고 해당 언어의 예제와 원문을 열 수 있다', () => {
    const base = 'https://kimchanhyung98.github.io/pretty-mermaid/'
    const readme = readFileSync(new URL('../' + file, import.meta.url), 'utf8')
    const header = readme.split(/^## /m, 1)[0]
    assert.ok(header.includes('href="' + other + '"'))
    assert.ok(header.includes('href="' + base + '?lang=' + lang + '"'))
    assert.ok(header.includes('href="' + source + '"'))
    const tokens = marked.lexer(readme)
    const commands = tokens.filter(token => token.type === 'code').map(token => token.text)
    assert.deepEqual(commands, ['npx skills add kimchanhyung98/pretty-mermaid'])
    const prompt = tokens.find(token => token.type === 'blockquote')
    assert.match(prompt?.text, lang === 'ko' ? /머메이드/ : /Mermaid/i)
    const images = new Set()
    marked.walkTokens(tokens, token => {
      if (token.type !== 'link' || token.tokens[0]?.type !== 'image') return
      const target = new URL(token.href)
      assert.equal(target.origin + target.pathname, base)
      assert.equal(target.searchParams.get('lang'), lang)
      assert.ok(Object.hasOwn(themes, target.searchParams.get('theme')), token.href)
      assert.ok(samples.some(({ id }) => '#' + id === target.hash), token.href)
      images.add(token.tokens[0].href)
    })
    const names = ['preview', 'themes']
    assert.deepEqual(images, new Set(names.map(name => base + imagesPath + name + '.webp')))
  })
}
