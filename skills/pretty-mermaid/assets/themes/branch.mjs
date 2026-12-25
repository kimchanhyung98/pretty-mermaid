import { arrowhead, number, textWidth } from './face.mjs'
import { iconSvg } from './icons.mjs'

// Add folder and file icons and wrap the whole tree in one card.
export function styleTree({ root, theme, element, colors, db }) {
  const labels = [...root.querySelectorAll('.treeView-node-label')]
  const { paddingX, rowIndent } = db.getConfig()
  const size = 18, offset = size + 7, center = offset - size / 2
  labels.forEach((label, i) => {
    const [left, top] = number(label, 'x', 'y')
    const next = labels[i + 1]
    const folder = label.classList.contains('treeView-node-dir') || (next && Number(next.getAttribute('x')) > left)
    const tone = folder ? colors[Math.floor(left / (paddingX + rowIndent)) % colors.length] : theme.muted
    const icon = iconSvg(folder ? 'folder' : 'source', element)
    for (const [key, value] of Object.entries({ x: left - offset, y: top - size / 2, width: size, height: size })) icon.setAttribute(key, value)
    icon.style.color = tone
    if (folder) label.classList.add('mf-folder')
    label.before(icon)
  })
  // Start each vertical line at the center of its folder icon.
  for (const line of root.querySelectorAll('.treeView-node-line')) {
    const [x1, x2] = number(line, 'x1', 'x2')
    if (x2 === 0 && x1 !== x2) {
      line.remove()
      continue
    }
    line.setAttribute('x1', x1 - center)
    line.setAttribute('x2', x1 === x2 ? x2 - center : x2 + paddingX - offset - 2)
  }
  const { x, y, width, height } = root.querySelector('.tree-view').getBBox()
  const pad = 14
  root.setAttribute('viewBox', [x - pad, y - pad, width + pad * 2, height + pad * 2].join(' '))
  root.querySelector('.tree-view').before(element('rect', { x: x - pad + 2, y: y - pad + 2, width: width + pad * 2 - 4,
    height: height + pad * 2 - 4, rx: theme.family ? 5 : 18, class: 'mf-tree' }))
}

export function styleFishbone(context) {
  const { root, theme, colors, blocks } = context
  let index = -1, tone
  // Each branch precedes its label and secondary causes.
  for (const el of root.querySelectorAll('.ishikawa-pair > *')) {
    if (el.classList.contains('ishikawa-branch')) tone = colors[++index % colors.length]
    el.style.setProperty('--tone', tone)
    for (const line of [el, ...el.querySelectorAll('line')]) {
      if (line.hasAttribute('marker-start')) line.setAttribute('marker-start', arrowhead(context, tone))
    }
    const box = el.querySelector('.ishikawa-label-box')
    if (!box) continue
    const [x, y, width, height] = number(box, 'x', 'y', 'width', 'height')
    for (const [key, value] of Object.entries({ x: x - 5, y: y - 5, width: width + 10, height: height + 10, rx: theme.family ? 5 : 11 })) box.setAttribute(key, value)
    blocks.push([box, tone])
  }
  const head = root.querySelector('.ishikawa-head-group')
  if (head) blocks.push([head, theme.error])
}

// Check the segment's height over the horizontal span it shares with the label.
function crossesLabel({ x, y, width, height }, [x1, y1, x2, y2]) {
  const start = Math.max(x, Math.min(x1, x2)), end = Math.min(x + width, Math.max(x1, x2))
  if (start > end) return false
  const at = x => y1 + (x - x1) * (y2 - y1) / (x2 - x1)
  const a = x1 === x2 ? y1 : at(start), b = x1 === x2 ? y2 : at(end)
  return Math.min(a, b) <= y + height && Math.max(a, b) >= y
}

// If a line crosses the label, try space above the point first, then to its left.
function placeWardleyLabel(label, x, links, groups, left, right) {
  const box = label.getBBox()
  if (!links.some(line => crossesLabel(box, line))) return
  const offset = Number(label.getAttribute('x')) - x
  for (const [anchor, center, lift] of [['middle', x, 5], ['end', x - offset - box.width / 2, 0]]) {
    const b = { x: center - box.width / 2, y: box.y - lift, width: box.width, height: box.height }
    if (b.x < left || b.x + b.width > right || links.some(line => crossesLabel(b, line))) continue
    if (groups.some(group => {
      if (group === label.parentNode) return false
      const a = group.getBBox()
      return b.x < a.x + a.width && b.x + b.width > a.x && b.y < a.y + a.height && b.y + b.height > a.y
    })) continue
    label.setAttribute('x', anchor === 'middle' ? x : x - offset)
    label.setAttribute('y', Number(label.getAttribute('y')) - lift)
    label.setAttribute('text-anchor', anchor)
    return
  }
}

export function styleWardley(context) {
  const { root, theme, element, colors, blocks, db } = context
  const [bottom] = root.querySelectorAll('.wardley-axes line')
  const side = root.querySelectorAll('.wardley-axes line')[1]
  if (!bottom || !side) return
  const [left, right] = number(bottom, 'x1', 'x2'), [top, base] = number(side, 'y1', 'y2')
  const cuts = [left, ...[...root.querySelectorAll('.wardley-stages line')].map(line => Number(line.getAttribute('x1'))), right]
  const stage = x => Math.max(0, cuts.findLastIndex(cut => cut <= x)) % colors.length
  const areas = element('g', { class: 'mf-stages' })
  for (let i = 0; i < cuts.length - 1; i++) {
    const area = element('rect', { x: cuts[i] + 3, y: top, width: cuts[i + 1] - cuts[i] - 6, height: base - top, rx: theme.family ? 5 : 16 })
    area.style.setProperty('--tone', colors[i % colors.length])
    areas.append(area)
  }
  root.querySelector('.wardley-axes').before(areas)
  root.querySelectorAll('.wardley-stage-label').forEach((label, i) => { label.style.fill = colors[i % colors.length] })
  const nodes = []
  const data = db.getWardleyData().nodes
  const links = [...root.querySelectorAll('.wardley-link, .wardley-trend')].map(line => number(line, 'x1', 'y1', 'x2', 'y2'))
  const groups = [...root.querySelectorAll('.wardley-node')]
  for (const [i, node] of groups.entries()) {
    const point = node.querySelector('circle, rect'), label = node.querySelector('text')
    if (!label) continue
    const x = point ? Number(point.getAttribute(point.localName === 'circle' ? 'cx' : 'x')) : Number(label.getAttribute('x'))
    const y = point ? Number(point.getAttribute(point.localName === 'circle' ? 'cy' : 'y')) : Number(label.getAttribute('y'))
    const tone = colors[stage(x)]
    nodes.push({ x, y, tone })
    node.style.setProperty('--tone', tone)
    if (point) {
      // Keep label positions set in the source.
      if (data[i].labelOffsetX == null && data[i].labelOffsetY == null && point.localName === 'circle') {
        placeWardleyLabel(label, x, links, groups, left, right)
      }
      blocks.push([node, tone])
      continue
    }
    // Use label cards for user anchors.
    const width = textWidth(label.textContent, '700 14px') + 24
    node.prepend(element('rect', { x: x - width / 2, y: y - 15, width, height: 30, rx: theme.family ? 5 : 11, class: 'mf-anchor' }))
    blocks.push([node, tone])
  }
  for (const line of root.querySelectorAll('.wardley-link')) {
    const [x, y] = number(line, 'x2', 'y2')
    const target = nodes.reduce((a, b) => Math.hypot(a.x - x, a.y - y) <= Math.hypot(b.x - x, b.y - y) ? a : b)
    if (!theme.family) line.style.stroke = target.tone
  }
}

const domains = { complex: 'result', complicated: 'accent', chaotic: 'error', clear: 'warning', confusion: 'violet' }

export function styleCynefin(context) {
  const { root, theme, blocks, db, element } = context
  const names = Object.keys(domains)
  const boxes = {}
  root.querySelectorAll('.cynefinDomain').forEach((box, i) => {
    const [x, y, width, height] = number(box, 'x', 'y', 'width', 'height')
    boxes[names[i]] = { x, y, width, height }
    for (const [key, value] of Object.entries({ x: x + 5, y: y + 5, width: width - 10, height: height - 10, rx: theme.family ? 5 : 20 })) box.setAttribute(key, value)
    box.removeAttribute('fill-opacity')
    box.removeAttribute('stroke')
  })
  const tone = i => theme[domains[names[i]]]
  root.querySelectorAll('.cynefinDomain').forEach((box, i) => {
    box.style.setProperty('--tone', tone(i))
    blocks.push([box, tone(i)])
  })
  root.querySelectorAll('.cynefinDomainLabel').forEach((label, i) => label.style.setProperty('--tone', tone(i)))
  root.querySelector('.cynefinConfusion')?.style.setProperty('--tone', theme.violet)
  const items = names.flatMap((name, i) => {
    const count = db.getDomains().get(name)?.items.length ?? 0
    return Array(name === 'confusion' ? Math.min(count, 4) : count).fill(tone(i))
  })
  root.querySelectorAll('.cynefin-items > g').forEach((item, i) => item.style.setProperty('--tone', items[i]))
  // Place links along shared boundaries to keep them clear of descriptions.
  const lines = root.querySelectorAll('.cynefinArrowLine'), labels = root.querySelectorAll('.cynefin-arrows text')
  let label = 0
  const used = new Map()
  db.getTransitions().forEach((edge, i) => {
    const line = lines[i], a = boxes[edge.from], b = boxes[edge.to]
    const text = edge.label ? labels[label++] : undefined
    if (!line) return
    const color = theme.family ? theme.line : theme[domains[edge.to]]
    line.style.stroke = color
    line.setAttribute('marker-end', arrowhead(context, color))
    if (text) text.style.fill = theme.family ? theme.fg : color
    if (!a || !b || (a.x !== b.x && a.y !== b.y)) return
    const across = a.y === b.y
    const key = [edge.from, edge.to].sort().join()
    const step = 44 + (used.get(key) ?? 0) * 38
    used.set(key, (used.get(key) ?? 0) + 1)
    const middle = across ? Math.max(a.x, b.x) : Math.max(a.y, b.y)
    const sign = (across ? b.x > a.x : b.y > a.y) ? 1 : -1
    const outer = across ? (a.y ? a.y + a.height - step : a.y + step) : (a.x ? a.x + a.width - step : a.x + step)
    line.setAttribute('d', across ? `M${middle - sign * 62} ${outer}H${middle + sign * 62}` : `M${outer} ${middle - sign * 34}V${middle + sign * 34}`)
    text?.setAttribute('x', across ? middle : outer + (a.x ? -12 : 12))
    text?.setAttribute('y', across ? outer - 9 : middle + 4)
    if (!across) text?.setAttribute('text-anchor', a.x ? 'end' : 'start')
    if (text) {
      const { x, y, width, height } = text.getBBox()
      text.before(element('rect', { x: x - 4, y: y - 1, width: width + 8, height: height + 2, rx: 4, fill: theme.bg }))
    }
  })
}

export function styleQuadrant({ root, theme, blocks }) {
  const { family, bg } = theme
  const base = mermaid.mermaidAPI.getSiteConfig().themeVariables
  const tones = [theme.result, theme.accent, theme.violet, theme.warning]
  const boxes = [...root.querySelectorAll('.quadrant')].map((area, i) => {
    const box = area.querySelector('rect')
    const [x, y, width, height] = number(box, 'x', 'y', 'width', 'height')
    for (const [key, value] of Object.entries({ x: x + 3, y: y + 3, width: width - 6, height: height - 6, rx: family ? 5 : 16 })) box.setAttribute(key, value)
    area.style.setProperty('--tone', tones[i])
    blocks.push([box, tones[i]])
    return { x, y, width, height, tone: tones[i] }
  })
  for (const point of root.querySelectorAll('.data-point')) {
    const dot = point.querySelector('circle')
    if (dot.getAttribute('fill') !== base.quadrantPointFill) continue
    const [x, y] = number(dot, 'cx', 'cy')
    const tone = boxes.find(box => x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height)?.tone ?? theme.accent
    dot.style.cssText = `fill:${tone};stroke:${bg};stroke-width:3px`
  }
}

// Assign a color to each top-level group and tint its children with that color.
export function styleTreemap({ root, colors, blocks }) {
  const items = [...root.querySelectorAll('.treemapSection:is(g), .treemapLeafGroup')].map(group => {
    const rect = group.querySelector('rect.treemapSection, rect.treemapLeaf')
    if (rect.matches('.treemapLeaf')) centerLeaf(group, rect.height.baseVal.value)
    else {
      // Mermaid omits only the name in narrow groups. Keep totals clear of names and adjacent groups.
      const label = group.querySelector('.treemapSectionLabel')
      const value = group.querySelector('.treemapSectionValue')
      if (value && (!label.textContent || label.getBoundingClientRect().right + 4 > value.getBoundingClientRect().left)) {
        value.style.display = 'none'
      }
    }
    const { e: x, f: y } = group.transform.baseVal.consolidate().matrix
    return { group, rect, x, y, right: x + rect.width.baseVal.value, bottom: y + rect.height.baseVal.value }
  })
  const holds = (a, b) => a !== b && a.x <= b.x && a.y <= b.y && a.right >= b.right && a.bottom >= b.bottom
  for (const item of items) item.parents = items.filter(other => holds(other, item)).length
  // The first group is the hidden root. If it has just one child group, color the next level instead.
  const level = items.filter(({ parents }) => parents === 1).length === 1 ? 2 : 1
  items.filter(({ parents }) => parents === level).forEach((top, i) => {
    const tone = colors[i % colors.length]
    for (const item of items) if (item === top || holds(top, item)) {
      item.group.style.setProperty('--tone', tone)
      if (item.rect.matches('.treemapLeaf')) blocks.push([item.rect, tone])
    }
  })
}

// Keep Mermaid's truncation in small cells and center the name and value together in larger cells.
function centerLeaf(group, height) {
  const label = group.querySelector('.treemapLabel')
  const value = group.querySelector('.treemapValue')
  if (label.style.display === 'none') return
  const size = Math.min(18, parseFloat(label.style.fontSize))
  label.style.fontSize = size + 'px'
  if (!value?.textContent || value.style.display === 'none') return
  const valueSize = Math.min(12, parseFloat(value.style.fontSize))
  value.style.fontSize = valueSize + 'px'
  value.style.dominantBaseline = 'middle'
  const gap = 5
  label.setAttribute('y', (height - valueSize - gap) / 2)
  value.setAttribute('y', (height + size + gap) / 2)
}

// Select cells for the minimap here and set colors in diagramCSS.
export function markMindmap({ root, theme, colors, blocks }) {
  for (const node of root.querySelectorAll('.mindmap-node')) {
    const section = /section-(\d+)/.exec(node.getAttribute('class'))
    blocks.push([node, section ? colors[section[1] % colors.length] : theme.accent])
  }
}
