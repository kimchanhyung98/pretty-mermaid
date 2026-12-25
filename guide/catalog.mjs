import { readFileSync } from 'node:fs'
import { translate } from '../skills/pretty-mermaid/assets/lang.mjs'
import { prepare, validateInputs } from '../skills/pretty-mermaid/scripts/inputs.mjs'

// The first catalog sets the generated page's default language.
const files = { en: 'samples.md', ko: 'samples.ko.md' }

// Use the link fragment because some Mermaid diagram types reject ID comments.
export function readCatalog(markdown, marked, lang = 'en') {
  const t = translate(lang)
  const samples = []
  let group, entry
  for (const token of marked.lexer(markdown)) {
    if (token.type === 'heading' && token.depth <= 3) {
      if (entry) throw Error(t('그림이 없는 예제: ', 'Missing diagram for ') + entry.title)
      if (token.depth === 2) group = token.text
      if (token.depth !== 3) continue
      const link = token.tokens[0]
      const id = link.href?.split('#')[1]
      const [label, title] = link.text?.split(' · ') ?? []
      if (!group || !label || !title || !id || /^guide(?:-\d+)?$/.test(id)) {
        throw Error(t('예제의 분류, 제목과 주소를 확인하세요. ', 'Check the example group, title, and link. ') + token.text)
      }
      entry = { group, label, title: link.text, id, lang, file: 'guide/' + files[lang] }
    }
    if (token.type !== 'code' || token.lang !== 'mermaid') continue
    if (!entry || !token.text.trim()) throw Error(t('예제 제목과 Mermaid 원문을 짝지어 작성하세요.', 'Pair each example heading with one Mermaid block.'))
    const sourceId = token.text.match(/^\s*%%\s*id:\s*(\S+)\s*$/m)?.[1]
    if (sourceId && sourceId.normalize('NFC') !== entry.id.normalize('NFC')) {
      throw Error(t('원문과 링크의 ID가 다릅니다. ', 'The source ID differs from the link ID. ') + entry.id)
    }
    samples.push({ ...entry, ...prepare(token.text, { direction: 'TD' }) })
    entry = undefined
  }
  if (entry) throw Error(t('그림이 없는 예제: ', 'Missing diagram for ') + entry.title)
  return validateInputs(samples, lang)
}

// Keep each example at the same address and position in both languages.
export function readSamples(marked) {
  const samples = Object.entries(files).map(([lang, file]) =>
    readCatalog(readFileSync(new URL(file, import.meta.url), 'utf8'), marked, lang))
  const [en, ko] = samples.map(list => list.map(({ id, diagram }) => id + ' ' + diagram).join('\n'))
  if (en !== ko) throw Error('Match the example IDs, order, and diagram types in samples.md and samples.ko.md.')
  return samples.flat()
}
