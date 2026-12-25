import { cardDiagram } from './cards.mjs'
import { translate } from '../../assets/lang.mjs'
import { changeNodes, finishNodes, prepareNodes, resetNodes } from './nodes.mjs'
import { styleExplorerServices } from '../../assets/themes/explorer/svg.mjs'
import { drawGrid } from '../../assets/themes/linework/svg.mjs'
import { iconSvg } from '../../assets/themes/icons.mjs'
import { mermaidConfig } from '../../assets/themes/index.mjs'
import { laneColors } from '../../assets/themes/roles.mjs'
import { diagramCSS } from '../../assets/themes/styles.mjs'
import { fitText } from '../../assets/themes/face.mjs'
import { styleGitGraph } from '../../assets/themes/git.mjs'
import { styleGroups } from '../../assets/themes/flowchart.mjs'
import { spaceSequence, styleSequence } from '../../assets/themes/sequence.mjs'
import { styleZen } from '../../assets/themes/zen.mjs'
import { styleArchitecture, styleBlocks, styleC4, styleKanban } from '../../assets/themes/system.mjs'
import { styleEvents, styleJourney, stylePacket, styleTimeline } from '../../assets/themes/plan.mjs'
import { markMindmap, styleCynefin, styleFishbone, styleQuadrant, styleTree, styleTreemap, styleWardley } from '../../assets/themes/branch.mjs'
import { colorXYLabels, styleXYChart } from '../../assets/themes/xy.mjs'

const stylers = {
  zenuml: styleZen,
  class: styleGroups, classDiagram: styleGroups, er: styleGroups, state: styleGroups, stateDiagram: styleGroups,
  'flowchart-v2': styleGroups, flowchart: styleGroups, 'flowchart-elk': styleGroups, swimlane: styleGroups,
  sequence: styleSequence, c4: styleC4, block: styleBlocks, kanban: styleKanban, architecture: styleArchitecture,
  eventmodeling: styleEvents, timeline: styleTimeline, journey: styleJourney, packet: stylePacket,
  treeView: styleTree, mindmap: markMindmap, ishikawa: styleFishbone, wardley: styleWardley, cynefin: styleCynefin,
  quadrantChart: styleQuadrant, treemap: styleTreemap, xychart: styleXYChart, gitGraph: styleGitGraph,
}

// A Mermaid foreignObject can contain HTML tags such as <br>.
// Parse as HTML and serialize as XML to close each tag in standalone SVGs.
function parseSvg(markup, t) {
  const root = new DOMParser().parseFromString(markup, 'text/html').body.firstElementChild
  if (root?.localName !== 'svg' || root.querySelector('.error-icon')) {
    throw Error(t('머메이드 SVG를 생성하지 못했습니다.', 'Mermaid failed to render an SVG.'))
  }
  return root
}

async function renderSvg(source, theme, host, t) {
  let data
  const db = await changeNodes(source, (type, next) => {
    if (keepsColors(theme)) return
    if (next.nodes) data = next
    prepareNodes(type, next, theme)
  })
  if (db.getCreatedActors && !keepsColors(theme)) source = spaceSequence(source, db, theme)
  let warning
  const { svg, diagramType } = await mermaid.render('mermaidDiagram', source, host).catch(error => {
    // The legacy state renderer in Mermaid 11.17.2 can fail even with a single transition.
    if (error.message?.includes('db.getRootDoc is not a function') && /^\s*stateDiagram\s*$/m.test(source)) {
      warning = t('구형 상태도 렌더러에서 오류가 발생해 stateDiagram-v2로 다시 그렸습니다.',
        'The legacy state renderer failed. Retried with stateDiagram-v2.')
      return mermaid.render('mermaidDiagram', source.replace(/^(\s*)stateDiagram(?=\s*$)/m, '$1stateDiagram-v2'), host)
    }
    throw error
  })
  let root = parseSvg(svg, t)
  // Dagre assumes one-line group titles. Reserve the measured height only for wrapped titles.
  if (diagramType === 'flowchart-v2' && !mermaid.mermaidAPI.getConfig().layout?.startsWith('elk')) {
    const titles = root.querySelectorAll('.cluster-label foreignObject')
    const height = Math.max(0, ...Array.from(titles, title => title.height.baseVal.value))
    const margin = mermaid.mermaidAPI.getConfig().flowchart.subGraphTitleMargin
    if (height > 30 && height > (margin?.bottom ?? 0)) {
      const init = JSON.stringify({ flowchart: { subGraphTitleMargin: { bottom: Math.ceil(height) } } })
      const spaced = source.replace(/^(?:---\r?\n[\s\S]*?\r?\n---\r?\n)?/, prefix => prefix + '%%{init: ' + init + '}%%\n')
      root = parseSvg((await mermaid.render('mermaidDiagram', spaced, host)).svg, t)
    }
  }
  return { root, diagramType, warning, data, db }
}

// Preserve explicit source colors by skipping card decoration.
// Compare only the colors the skill sets because a theme name alone leaves those colors intact.
function keepsColors(theme) {
  const config = mermaid.mermaidAPI.getConfig(), site = mermaid.mermaidAPI.getSiteConfig()
  const own = config.themeVariables, base = site.themeVariables
  return Object.keys(config.theme === site.theme ? base : mermaidConfig(theme).themeVariables).some(key => /^#|^rgb|^hsl/.test(base[key]) && own[key] !== base[key])
}

// Scope each rule to a diagram ID so multiple diagrams can share a page.
// Repeat the ID to override type-specific defaults while preserving inline styles.
function scopedStyle(root, css) {
  const sheet = new CSSStyleSheet()
  sheet.replaceSync(css)
  const style = document.createElementNS(root.namespaceURI, 'style')
  style.textContent = Array.from(sheet.cssRules, ({ selectorText, style }) => `#${root.id}#${root.id} :is(${selectorText}) {${style.cssText}}`).join('\n')
  return style
}

// Show only node positions and colors in the minimap to avoid tiny text.
function minimapBlocks(root, blocks) {
  if (!blocks.length) return
  const origin = root.getBoundingClientRect()
  const scale = root.viewBox.baseVal.width / origin.width
  return blocks.map(([el, color, tail]) => {
    const box = el.getBoundingClientRect(), bottom = tail?.getBoundingClientRect().bottom ?? box.bottom
    return [box.x - origin.x, box.y - origin.y, box.width, bottom - box.y].map(value => Math.round(value * scale)).concat(color)
  })
}

function sizeSvg(root, diagramType, t) {
  // Trim the large C4 margins that make the text appear small.
  if (diagramType === 'c4') {
    const { x, y, width, height } = root.getBBox()
    root.setAttribute('viewBox', [x - 20, y - 20, width + 40, height + 40].join(' '))
  }
  // Radar axes, legacy class labels, Cynefin titles, and Wardley map names can exceed Mermaid's bounds.
  if (!root.hasAttribute('viewBox') || ['radar', 'class', 'cynefin', 'wardley', 'gitGraph'].includes(diagramType)) {
    const bounds = root.getBBox()
    const original = root.hasAttribute('viewBox') ? root.viewBox.baseVal : bounds
    const x = Math.min(original.x, bounds.x - 12), y = Math.min(original.y, bounds.y - 12)
    const right = Math.max(original.x + original.width, bounds.x + bounds.width + 12)
    const bottom = Math.max(original.y + original.height, bounds.y + bounds.height + 12)
    root.setAttribute('viewBox', [x, y, right - x, bottom - y].join(' '))
  }
  const width = Math.ceil(root.viewBox.baseVal.width)
  const height = Math.ceil(root.viewBox.baseVal.height)
  if (!(width > 0 && height > 0)) throw Error(t('머메이드 SVG 크기를 확인할 수 없습니다.',
    'Cannot determine the Mermaid SVG dimensions.'))
  root.setAttribute('width', width)
  root.setAttribute('height', height)
  root.style.removeProperty('max-width')
  return { width, height }
}

// If the source still exceeds the limit after stripping comments, Mermaid returns a valid SVG with a warning.
function outputProblem(root, source, t) {
  const limit = mermaid.mermaidAPI.getSiteConfig().maxTextSize
  if (source.length > limit && root.querySelectorAll('.node').length === 1 &&
      root.querySelector('.nodeLabel')?.textContent.includes('Maximum text size in diagram exceeded')) {
    return t('머메이드 렌더링 한도(' + limit + '자)를 초과했습니다. 원문을 나누거나 이미지 크기를 줄이세요.',
      'Mermaid exceeded its limit of ' + limit + ' characters. Split the source or shrink embedded images.')
  }
  // Check actual images in labels, ignoring example URLs in descriptions. Keep external references out of standalone SVGs.
  for (const image of root.querySelectorAll('img, image')) {
    const url = image.getAttribute('src') ?? image.getAttribute('href') ?? image.getAttribute('xlink:href')
    if (image.hasAttribute('srcset') || (url && !/^(?:data:image\/|#)/i.test(url.trim()))) {
      return t('그림에 외부 이미지 참조가 있습니다. 검수한 이미지를 데이터 URL로 포함하세요.',
        'The diagram references an external image. Embed a verified image as a data URL.')
    }
  }
}

function decorate(context) {
  const { root, diagramType, theme, data } = context
  root.append(scopedStyle(root, diagramCSS(theme)))
  if (data) finishNodes(context)
  const style = theme.family === 'explorer' && diagramType === 'architecture' ? styleExplorerServices : stylers[diagramType]
  style?.(context)
  if (theme.family === 'linework' && diagramType === 'xychart') drawGrid(context)
}

async function withHost(draw) {
  // Use a wide rendering area because narrow SVGs cause Mermaid to underestimate text sizes.
  const host = document.createElement('div')
  host.style.cssText = 'position:fixed;top:0;left:-10000px;width:10000px;visibility:hidden'
  document.body.append(host)
  try {
    return await draw(host)
  } catch (error) {
    // Parser errors can contain deep references. Send Playwright only the message with line and column information.
    throw Error(error?.message ?? String(error))
  } finally {
    resetNodes()
    host.remove()
  }
}

export function originalSvg(source, lang) {
  const t = translate(lang)
  return withHost(async host => {
    host.style.width = '1280px'
    mermaid.initialize({ startOnLoad: false, theme: 'default' })
    const { svg } = await mermaid.render('mfOriginal', source, host)
    const root = parseSvg(svg, t)
    const problem = outputProblem(root, source, t)
    if (problem) throw Error(problem)
    root.style.removeProperty('max-width')
    return new XMLSerializer().serializeToString(root)
  })
}

// Use the same renderer for initial output and HTML theme changes.
export async function diagram({ source, id, native, theme, grid, lang }) {
  if (!native) {
    const graph = await cardDiagram(source, lang)
    if (graph) return graph
  }
  return withHost(host => nativeDiagram({ source, id, theme, grid, lang }, host))
}

async function nativeDiagram({ source, id, theme, grid, lang }, host) {
  const t = translate(lang)
  const { root, diagramType, warning, data, db } = await renderSvg(source, theme, host, t)
  const skip = outputProblem(root, source, t)
  if (skip) return { skip }
  function element(tag, attributes) {
    const el = document.createElementNS(root.namespaceURI, tag)
    for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value)
    return el
  }
  if (grid) {
    const line = 'color-mix(in srgb, ' + theme.line + ' 10%, ' + theme.bg + ') 1px, transparent 1px'
    root.style.backgroundImage = 'linear-gradient(' + line + '), linear-gradient(90deg, ' + line + ')'
    root.style.backgroundSize = '26px 26px'
    root.style.backgroundPosition = '-1px -1px'
  }
  const blocks = []
  const context = { root, diagramType, source, theme, lang, element, data, db, blocks, colors: laneColors(theme) }
  // Keep the SVG attached until serialization because styling depends on text and shape measurements.
  host.append(root)
  if (!keepsColors(theme)) decorate(context)
  if (diagramType === 'xychart') colorXYLabels(context)
  fitText(root)
  for (const mark of root.querySelectorAll('i[data-icon]:empty')) mark.append(iconSvg(mark.dataset.icon, element))
  if (diagramType === 'wardley' && theme.mode === 'dark') {
    for (const label of root.querySelectorAll('.wardley-node--anchor .wardley-node-label[fill="#000"]')) label.setAttribute('fill', theme.fg)
    for (const line of root.querySelectorAll('.wardley-stages line[stroke="#000"]')) line.setAttribute('stroke', theme.line)
    // Mermaid paints a white background behind annotation numbers and descriptions.
    for (const shape of root.querySelectorAll('.wardley-annotations [fill="white"]')) shape.setAttribute('fill', theme.surface)
  }

  const { width, height } = sizeSvg(root, diagramType, t)
  root.style.backgroundColor = theme.bg
  const title = root.querySelector(':scope > title')?.textContent || id
  const description = root.querySelector(':scope > desc')?.textContent
  const content = { title, blocks: minimapBlocks(root, blocks), svg: new XMLSerializer().serializeToString(root) }
  if (diagramType === 'zenuml') content.zen = true
  const node = { id: 'diagram', type: 'native', data: content, width, height, position: { x: 0, y: 0 }, selectable: false }
  const c4ScreenWidth = diagramType === 'c4' ? screen.availWidth : undefined
  return { type: 'native', diagramType, c4ScreenWidth, warning, title, description, width, height, nodes: [node], edges: [] }
}
