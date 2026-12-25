import { readFileSync } from 'node:fs'
import { basename, extname } from 'node:path'
import { translate } from '../assets/lang.mjs'
import { mermaidConfig } from '../assets/themes/index.mjs'
import { contextOptions } from './runtime.mjs'

// Change only the top-level declaration, preserving YAML frontmatter, multiline directives, and comments.
const preamble = /^\s*(?:---[ \t]*\r?\n[\s\S]*?\n---[ \t]*\r?\n\s*)?(?:%%(?:\{[\s\S]*?\}%%|[^\n]*\n)\s*)*/
const declaration = /^([\w-]+)\b(?:[ \t]+(TB|TD|LR|BT|RL|[<>^v])(?=\s|;|$))?/
const flowcharts = new Set(['flowchart', 'flowchart-elk', 'graph'])
const invalidIdChars = /[^\p{L}\p{N}_-]+/gu
const aliases = { TB: 'TD', v: 'TD', '^': 'BT', '>': 'LR', '<': 'RL' }
export function prepare(source, settings, overrideDirection) {
  const prefix = preamble.exec(source)[0]
  const [header, diagram, original] = declaration.exec(source.slice(prefix.length)) ?? []
  if (!flowcharts.has(diagram)) return { source, diagram }
  const direction = overrideDirection || !original ? settings.direction : original
  if (direction !== original) {
    source = prefix + diagram + ' ' + direction + source.slice(prefix.length + header.length)
  }
  return { source, diagram, direction: aliases[direction] ?? direction }
}

function blocks(file, marked, { resolved, overrideDirection, values }) {
  const text = readFileSync(file, 'utf8').trim()
  const code = []
  if (/\.md$/i.test(file)) {
    marked.walkTokens(marked.lexer(text), token => {
      if (token.type === 'code' && /^mermaid(?:\s|$)/i.test(token.lang)) code.push(token.text)
    })
  } else code.push(text)
  const stem = basename(file, extname(file)).normalize('NFC').replace(invalidIdChars, '-')
  return code.map((source, i) => {
    const name = source.match(/^\s*%%\s*id:\s*(\S+)\s*$/m)?.[1]
    const id = name ?? (code.length === 1 ? stem : stem + '-' + (i + 1))
    const lang = values?.lang ?? (/\p{Script=Hangul}/u.test(source) ? 'ko' : 'en')
    return { ...prepare(source, resolved, overrideDirection), id, file, lang }
  })
}

export function readInputs(options, marked) {
  const items = options.files.flatMap(file => blocks(file, marked, options))
  return validateInputs(items, options.values?.lang)
}

export function validateInputs(items, lang) {
  if (!items.length) throw Error(translate(lang)('변환할 Mermaid 다이어그램이 없습니다.', 'No Mermaid diagrams found.'))
  const ids = new Set()
  const normalized = items.map(item => {
    const t = translate(item.lang)
    const id = item.id.normalize('NFC')
    if (!id || id.match(invalidIdChars)) throw Error(t('그림 ID에는 문자, 숫자, _, -만 사용하세요. ',
      'Diagram IDs can contain only letters, numbers, _, and -. Invalid ID: ') + id)
    const key = id.toLowerCase()
    if (ids.has(key)) throw Error(t('중복된 그림 ID: ', 'Duplicate diagram ID: ') + id)
    ids.add(key)
    return { ...item, id }
  })
  for (const { source, id, lang } of normalized) {
    if (/\blayout["']?\s*:\s*["']?tidy-tree\b/i.test(source)) {
      console.warn('[' + id + '] ' + translate(lang)('tidy-tree 확장이 없어 머메이드 기본 배치를 사용합니다.',
        'The tidy-tree extension is unavailable. Using the default Mermaid layout.'))
    }
  }
  return normalized
}

// Check actual image nodes because paths and URLs may appear only in descriptions or comments.
export async function offlineItems(browser, items, mermaidPath, theme) {
  const candidates = items.filter(({ diagram, source }) =>
    flowcharts.has(diagram) && source.includes('@{') && source.includes('img'))
  if (!candidates.length) return items
  const page = await browser.newPage(contextOptions)
  const skipped = new Set()
  try {
    await page.addScriptTag({ path: mermaidPath })
    await page.evaluate(config => mermaid.initialize(config), mermaidConfig(theme))
    for (const item of candidates) {
      const paths = await page.evaluate(async source => {
        const { db } = await mermaid.mermaidAPI.getDiagramFromText(source)
        const images = [...db.getVertices().values()].map(v => v.img?.trim()).filter(Boolean)
        const urls = images.filter(url => !/^data:image\//i.test(url))
        if (urls.length) {
          // Keep signatures, credentials, and data URL payloads out of logs.
          return urls.map(url => /^data:/i.test(url) ? 'data:…' : url.split(/[?#]/)[0].replace(/\/\/[^/]*@/, '//'))
        }
      }, item.source).catch(error => { throw Error(item.file + ' [' + item.id + '] ' + error.message) })
      if (!paths) continue
      skipped.add(item)
      const message = translate(item.lang)('이 그림을 제외합니다. 오프라인에서 포함할 수 없는 이미지입니다.',
        'Skipping diagram. These images are unavailable offline:')
      console.error(item.file + ' [' + item.id + '] ' + message + ' ' + paths.join(', '))
    }
  } finally {
    await page.close()
  }
  return items.filter(item => !skipped.has(item))
}
