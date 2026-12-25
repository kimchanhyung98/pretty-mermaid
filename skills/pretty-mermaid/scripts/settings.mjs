import { parseArgs } from 'node:util'
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { translate } from '../assets/lang.mjs'
import { themes } from '../assets/themes/index.mjs'

const project = '.pretty-mermaid.json'
const history = '.temp/pretty-mermaid/last.json'
const defaults = new URL('../assets/defaults.json', import.meta.url)

// Mermaid declarations for new diagrams. Some types accept multiple declarations.
const diagrams = new Set([
  'auto', 'flowchart', 'graph', 'flowchart-elk', 'sequenceDiagram', 'classDiagram', 'classDiagram-v2',
  'stateDiagram', 'stateDiagram-v2', 'erDiagram', 'journey', 'gantt', 'pie', 'quadrantChart',
  'requirement', 'requirementDiagram', 'gitGraph', 'C4Context', 'C4Container', 'C4Component',
  'C4Dynamic', 'C4Deployment', 'mindmap', 'timeline', 'zenuml', 'sankey', 'sankey-beta',
  'xychart', 'xychart-beta', 'block', 'block-beta', 'packet', 'packet-beta', 'kanban',
  'architecture-beta', 'radar-beta', 'treemap', 'treemap-beta', 'venn-beta', 'info',
  'eventmodeling', 'eventmodeling-beta', 'swimlane-beta', 'treeView-beta', 'ishikawa', 'ishikawa-beta',
  'wardley-beta', 'cynefin-beta', 'railroad-beta', 'railroad-abnf-beta', 'railroad-ebnf-beta', 'railroad-peg-beta',
])

function validate(data, origin, t) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw Error(t(origin + '에 JSON 객체가 필요합니다.', 'Expected a JSON object in ' + origin))
  }
  for (const [key, value] of Object.entries(data)) {
    switch (key) {
      case 'theme':
        if (typeof value === 'string' && Object.hasOwn(themes, value)) continue
        break
      case 'diagram':
        if (diagrams.has(value)) continue
        break
      case 'direction':
        if (['TD', 'LR', 'BT', 'RL'].includes(value)) continue
        break
      case 'grid':
        if (value === null || typeof value === 'boolean') continue
        break
      case 'format': {
        if (typeof value !== 'string') break
        const types = new Set(value.split(',').map(type => type.trim()))
        if (![...types].every(type => ['html', 'png', 'svg'].includes(type))) break
        data.format = [...types].join(',')
        continue
      }
      default: throw Error(t(origin + '에 알 수 없는 설정이 있습니다. ', 'Unknown setting in ' + origin + ': ') + key)
    }
    throw Error(t(origin + '의 ' + key + ' 값이 올바르지 않습니다. ',
      'Invalid value for ' + key + ' in ' + origin + ': ') + JSON.stringify(value))
  }
  return data
}

function read(path, t) {
  const text = readFileSync(path, 'utf8')
  let data
  try {
    data = JSON.parse(text)
  } catch (error) {
    throw Error(t(path + '의 JSON을 읽을 수 없습니다. ', 'Invalid JSON in ' + path + ': ') + error.message)
  }
  return validate(data, path, t)
}

function write(path, data) {
  mkdirSync(dirname(path), { recursive: true })
  const temp = path + '.' + randomUUID() + '.tmp'
  try {
    writeFileSync(temp, JSON.stringify(data, null, 2) + '\n', { flag: 'wx' })
    renameSync(temp, path)
  } finally {
    rmSync(temp, { force: true })
  }
}

function settings(options, t) {
  const base = read(defaults, t)
  const changes = Object.fromEntries(Object.keys(base).filter(k => options[k] !== undefined).map(k => [k, options[k]]))
  if (options['auto-grid']) {
    if (options.grid !== undefined) throw Error(t('--auto-grid와 --grid 또는 --no-grid를 함께 사용할 수 없습니다.',
      'Use --auto-grid, --grid, or --no-grid separately.'))
    changes.grid = null
  }
  validate(changes, t('명령행', 'command line options'), t)
  if (options['reset-settings']) {
    if (Object.keys(changes).length || options.last) throw Error(t('--reset-settings는 단독으로 사용하세요.', 'Use --reset-settings alone.'))
    if (existsSync(project)) write(project, {})
    return { resolved: base }
  }
  const saved = existsSync(project) ? read(project, t) : {}
  if (options['save-settings']) {
    if (options.last || !Object.keys(changes).length) throw Error(t('저장할 항목을 직접 지정하세요.', 'Specify the settings to save explicitly.'))
    write(project, { ...saved, ...changes })
  }
  let last
  if (options.last) {
    if (existsSync(history)) last = read(history, t)
    else console.warn(t('이전 생성 기록이 없어 프로젝트 설정과 기본값을 사용합니다.',
      'No previous render found. Using project preferences and defaults.'))
  }
  return {
    resolved: { ...base, ...saved, ...last, ...changes },
    overrideDirection: changes.direction !== undefined,
  }
}

export function remember(settings, items) {
  const types = new Set(items.map(item => item.diagram))
  const directions = new Set(items.map(item => item.direction).filter(Boolean))
  const diagram = types.size === 1 && diagrams.has(items[0].diagram) ? items[0].diagram : 'auto'
  const direction = directions.size === 1 ? [...directions][0] : settings.direction
  write(history, { ...settings, diagram, direction })
}

function usage(t) {
  return [
    'node scripts/render.mjs --out <dir> [options] [--lang en|ko] [--jobs 1-4] [--replace] [--native] <file> ...',
    'node scripts/render.mjs --show-settings [--last] [options]',
    'node scripts/render.mjs --save-settings <options>',
    'node scripts/render.mjs --reset-settings',
    'node scripts/render.mjs --help | --list-themes [--lang en|ko]',
    t('설정', 'Options') + '   --theme <name>  --direction TD|LR|BT|RL  --grid | --no-grid | --auto-grid  --format png,svg,html',
    t('--lang을 생략하면 그림마다 원문에 한글이 있으면 한국어, 없으면 영어로 자동 라벨을 표시합니다.',
      'Without --lang, each diagram uses Korean labels if its source contains Hangul and English otherwise.'),
    t('새 그림의 유형은 설정 조회·저장 시 --diagram auto 또는 머메이드 선언어로 지정합니다.',
      'When checking or saving settings, use --diagram auto or a Mermaid declaration for new diagrams.'),
    t('기본값은 그림마다 PNG 한 파일입니다. 이전 설정을 사용하려면 --last를 추가하세요.',
      'The default output is one PNG per diagram. Use --last to reuse the previous settings.'),
  ].join('\n')
}

function parseOptions() {
  return parseArgs({
    allowPositionals: true, allowNegative: true,
    options: {
      out: { type: 'string' }, replace: { type: 'boolean' }, native: { type: 'boolean' },
      theme: { type: 'string' }, format: { type: 'string' }, jobs: { type: 'string' }, lang: { type: 'string' },
      diagram: { type: 'string' }, direction: { type: 'string' }, last: { type: 'boolean' },
      grid: { type: 'boolean' }, 'auto-grid': { type: 'boolean' },
      'show-settings': { type: 'boolean' }, 'save-settings': { type: 'boolean' }, 'reset-settings': { type: 'boolean' },
      'list-themes': { type: 'boolean' }, help: { type: 'boolean' },
    },
  })
}

function options({ positionals: files, values }, t) {
  if (values.lang !== undefined && !['ko', 'en'].includes(values.lang)) {
    throw Error('Use --lang en or --lang ko.')
  }
  if (values.help) {
    console.log(usage(t))
    process.exit(0)
  }
  if (values['list-themes']) {
    for (const [id, theme] of Object.entries(themes)) console.log(id, theme.mode, t(theme.name, theme.nameEn))
    process.exit(0)
  }
  const commands = ['show-settings', 'save-settings', 'reset-settings'].filter(k => values[k])
  if (commands.length) {
    if (commands.length > 1 || files.length || ['out', 'replace', 'native', 'jobs', 'lang'].some(k => k in values)) {
      throw Error(t('설정 조회·저장·초기화는 렌더링과 분리하여 하나씩 실행하세요.',
        'Run one settings command at a time, separately from rendering.'))
    }
    console.log(JSON.stringify(settings(values, t).resolved, null, 2))
    process.exit(0)
  }
  if (!values.out || !files.length) throw Error(t('출력 폴더와 입력 파일을 하나 이상 지정하세요.',
    'Specify an output directory and at least one input file.'))
  if (values.diagram !== undefined) throw Error(t('기존 그림의 유형은 원문에서 지정하세요.',
    'Specify the diagram type in the source file.'))
  if (values.jobs !== undefined && !/^[1-4]$/.test(values.jobs)) throw Error(t('--jobs는 1부터 4까지 지정하세요.',
    'Set --jobs to an integer from 1 to 4.'))
  return { files, values, ...settings(values, t) }
}

export function command() {
  let t = translate('en')
  try {
    const args = parseOptions()
    t = translate(args.values.lang)
    return options(args, t)
  } catch (error) {
    throw Error(error.message + '\n' + usage(t))
  }
}
