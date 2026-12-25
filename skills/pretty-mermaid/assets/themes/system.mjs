import { translate } from '../lang.mjs'
import { cardLabel, shapeLabel } from './card.mjs'
import { arrowhead, cardFace, folderEdgeY, plain } from './face.mjs'
import { iconSvg } from './icons.mjs'
import { mix } from './colors.mjs'

const c4Roles = {
  person: ['사람', 'Person', 'actor', 'violet'], system: ['시스템', 'System', 'system', 'accent'],
  container: ['컨테이너', 'Container', 'container', 'accent'], component: ['컴포넌트', 'Component', 'component', 'result'],
}

function joinFolders(line, rel, folders) {
  const { startPoint: a, endPoint: b } = rel
  const y1 = folderEdgeY(folders.get(rel.from), a.x, a.y)
  const y2 = folderEdgeY(folders.get(rel.to), b.x, b.y)
  if (y1 === a.y && y2 === b.y) return
  if (line.localName === 'line') {
    line.setAttribute('y1', y1)
    line.setAttribute('y2', y2)
  } else {
    // C4 alternates lines and quadratic curves. Preserve the original control points.
    const d = line.getAttribute('d').trim()
    line.setAttribute('d', d.replace(/^M\S+/, `M${a.x},${y1}`).replace(/\S+$/, `${b.x},${y2}`))
  }
}

// Move the midpoint of a vertical line to the nearest clear side of a system boundary or title strip.
function clearBoundary(edge, text, areas) {
  for (const area of areas) {
    if (text.x + text.width < area.x || text.x > area.x + area.width) continue
    const above = area.y - text.height - 6
    const bottom = area.y + area.height
    if (text.y > above && text.y < area.y + 36 && above > edge.y + 4) return above - text.y
    if (text.y < bottom + 6 && text.y + text.height > bottom - 6 && bottom + 6 + text.height < edge.y + edge.height - 4) return bottom + 6 - text.y
  }
  return 0
}

// Move relationship and technology labels together, preserving explicit offsets from the source.
function placeRelation(line, labels, rel, areas) {
  const edge = line.getBBox()
  const text = labels.getBBox()
  if (rel.from === rel.to) {
    if (!rel.offsetX) labels.setAttribute('transform', `translate(${edge.x + edge.width + 6 - text.x},0)`)
    return
  }
  const horizontal = edge.width >= edge.height
  if (!horizontal && !rel.offsetY) {
    const dy = clearBoundary(edge, text, areas)
    if (dy) {
      for (const row of labels.children) row.y.baseVal.getItem(0).value += dy
      text.y += dy
    }
  }
  const [along, span, axis, size] = horizontal ? ['x', 'width', 'y', 'height'] : ['y', 'height', 'x', 'width']
  if (!edge[span] || text[along] + text[span] < edge[along] || text[along] > edge[along] + edge[span]) return
  // For sloped lines, measure clearance only across the span of the text.
  const length = line.getTotalLength()
  const start = line.getPointAtLength(0), end = line.getPointAtLength(length)
  const at = value => line.getPointAtLength(length * (value - start[along]) / (end[along] - start[along]))[axis]
  const a = at(text[along]), b = at(text[along] + text[span])
  const before = Math.min(a, b) - text[axis] - text[size] - 5
  const after = Math.max(a, b) - text[axis] + 5
  if (before >= 0 || after <= 0) return
  const lower = rel.offsetY ? rel.offsetY > 0 : start.y > end.y
  const shift = horizontal ? (lower ? after : before) : (rel.offsetX < 0 ? before : after)
  labels.setAttribute('transform', horizontal ? `translate(0,${shift})` : `translate(${shift},0)`)
}

// Use flowchart title tabs and header colors for C4 boundaries and architecture groups.
function groupTitle({ theme, element }, box, tone, label) {
  const { x, y, width } = box.getBBox()
  const bounds = label.getBBox()
  if (!bounds.width) return tone
  const inset = theme.family ? 0 : 4
  const w = theme.family === 'linework' ? width : Math.min(width, bounds.x + bounds.width - x + 12)
  const height = Math.max(30, bounds.y + bounds.height - y + 5)
  const fill = theme.family ? tone : mix(tone, theme.bg, theme.mode === 'dark' ? .24 : .12)
  box.after(element('rect', { x: x + inset, y: y + inset, width: w - 2 * inset, height: height - 2 * inset,
    rx: theme.family ? 4 : 12, fill, stroke: 'none' }))
  return theme.family ? theme.tabInk ?? theme.bg : tone
}

export function styleC4(context) {
  const { root, theme, lang, db, blocks, element, colors } = context
  const t = translate(lang)
  const heading = root.querySelector(':scope > text')
  if (heading) {
    // Mermaid reserves title space independently of font size. Center the title just above the content.
    heading.style.display = 'none'
    const { x, y, width } = root.getBBox()
    heading.style.display = ''
    heading.classList.add('mf-heading')
    heading.setAttribute('x', x + width / 2)
    heading.setAttribute('y', y - 36)
    heading.style.textAnchor = 'middle'
  }
  const tones = new Map()
  const folders = new Map()
  const lines = root.querySelectorAll(':scope > g > line, :scope > g > path')
  for (const shape of db.getC4ShapeArray()) {
    // Select shapes only because built-in Mermaid symbols also use IDs such as `database`.
    const el = root.querySelector('.c4-shape#' + CSS.escape(root.id + '-' + shape.alias))
    const box = el?.querySelector(':scope > .label-container, :scope > rect, :scope > path')
    if (!box) continue
    const [, outside, kind, suffix] = /^(external_)?(\w+?)(?:_(db|queue))?$/.exec(shape.typeC4Shape.text)
    const [ko, en, icon, color] = c4Roles[kind] ?? c4Roles.system
    const tone = outside ? theme.muted : suffix === 'db' ? theme.violet : suffix === 'queue' ? theme.warning : theme[color]
    tones.set(shape.alias, tone)
    blocks.push([el, tone])
    const label = {
      name: outside ? t('외부 ' + ko, 'External ' + en) : t(ko, en), tag: plain(shape.techn?.text),
      title: plain(shape.label.text), note: plain(shape.descr?.text) || undefined,
      icon: suffix === 'db' ? 'database' : suffix ?? icon,
    }
    const rect = box.localName === 'rect'
    const { width, height } = shape
    el.style.setProperty('--tone', tone)
    el.querySelector(':scope > .label')?.remove()
    if (shape.bgColor || shape.borderColor) el.classList.add('mf-custom')
    else box.removeAttribute('style')
    // For explicit person shapes, place text only on the torso.
    const body = kind === 'person' && box.querySelector(':scope > rect')
    if (body) label.icon = undefined
    if (body && !shape.borderColor) {
      for (const part of box.querySelectorAll(':scope > rect, :scope > circle')) part.style.stroke = tone
    }
    const bounds = body ? body.getBBox() : { x: -width / 2, y: -height / 2, width, height }
    const face = cardFace(context, bounds,
      rect ? cardLabel({ id: shape.alias }, label, theme) : shapeLabel(label, theme), tone)
    if (shape.fontColor) face.querySelector('.mf-card, .mf-shape').style.color = shape.fontColor
    if (suffix === 'db' && box.localName === 'path') {
      // Two half ellipses form the cylinder top. The first point's height gives the vertical radius.
      const cap = box.getPointAtLength(0).y
      face.querySelector('.mf-shape').style.paddingBlock = `${2 * cap + 4}px ${cap}px`
    }
    if (suffix === 'queue' && box.localName === 'path') {
      // Keep the role and name on one line to fit the shallow horizontal cylinder.
      face.querySelector('.mf-shape').style.paddingBlock = '0'
      Object.assign(face.querySelector('.mf-role').style, { display: 'inline', marginRight: '8px' })
      const title = face.querySelector('.mf-title')
      if (title) title.style.display = 'inline'
    }
    if (rect) {
      el.classList.add('mf-node')
      if (theme.family === 'explorer') {
        const tab = face.querySelector('.mf-tab')
        if (tab) {
          tab.style.minWidth = '0'
          folders.set(shape.alias, { x: shape.x, y: shape.y, tab })
        }
        const x = Number(box.getAttribute('x')), y = Number(box.getAttribute('y')) + 21
        box.setAttribute('y', y)
        box.setAttribute('height', height - 21)
        box.after(element('rect', { x, y, width: 4, height: height - 21, class: 'mf-stripe' }))
      }
    }
    el.append(face)
  }
  const areas = db.getBoundaries().filter(({ width }) => width > 0)
  db.getRels().forEach((rel, i) => {
    let line = lines[i]
    if (!line) return
    if (folders.size) joinFolders(line, rel, folders)
    // Mermaid gives self-relations zero length. Draw a loop to the right instead.
    if (rel.from === rel.to && !line.getTotalLength()) {
      const { x, y } = rel.startPoint
      const loop = element('path', { d: `M${x},${y - 10} h24 v20 h-24`, fill: 'none' })
      for (const end of ['marker-start', 'marker-end']) if (line.hasAttribute(end)) loop.setAttribute(end, line.getAttribute(end))
      line.replaceWith(loop)
      line = loop
    }
    const tone = rel.lineColor ?? (theme.family ? theme.line : tones.get(rel.to) ?? theme.accent)
    line.setAttribute('stroke', tone)
    line.setAttribute('stroke-width', 2)
    for (const end of ['marker-start', 'marker-end']) if (line.hasAttribute(end)) line.setAttribute(end, arrowhead(context, tone))
    const labels = element('g', {})
    while (line.nextElementSibling?.localName === 'text') {
      const text = line.nextElementSibling
      if (!text.textContent.trim()) {
        text.remove()
        continue
      }
      text.classList.add('mf-line-label')
      if (!rel.textColor) text.style.fill = theme.family ? theme.fg : tone
      if (!rel.offsetX) text.setAttribute('x', (rel.startPoint.x + rel.endPoint.x) / 2)
      else if (labels.firstChild) text.setAttribute('x', labels.firstChild.getAttribute('x'))
      labels.append(text)
    }
    if (!labels.firstChild) return
    // Keep labels above all connectors, including those drawn later.
    line.parentNode.append(labels)
    placeRelation(line, labels, rel, areas)
  })
  areas.forEach((area, i) => {
    const tone = colors[i % colors.length]
    const rect = [...root.querySelectorAll(':scope > g > rect')].find(rect => Number(rect.getAttribute('x')) === area.x &&
      Number(rect.getAttribute('y')) === area.y && Number(rect.getAttribute('width')) === area.width)
    if (!rect) return
    for (const side of ['rx', 'ry']) rect.setAttribute(side, theme.family ? 5 : 16)
    if (!area.borderColor) rect.setAttribute('stroke', mix(tone, theme.border, .55))
    if (!area.bgColor) {
      rect.setAttribute('fill', tone)
      rect.setAttribute('fill-opacity', theme.mode === 'dark' ? .08 : .05)
    }
    rect.parentNode.querySelectorAll('text').forEach((text, j) => {
      text.setAttribute('x', area.x + 16)
      text.style.textAnchor = 'start'
      text.setAttribute('transform', 'translate(0,8)')
      for (const line of text.querySelectorAll('tspan')) line.setAttribute('x', area.x + 16)
      text.classList.add(j ? 'mf-area-note' : 'mf-area-name')
      if (area.fontColor) return
      text.style.fill = j ? theme.fg : tone
      if (!j && !area.bgColor) text.style.fill = groupTitle(context, rect, tone, text)
    })
  })
}

const serviceIcons = { server: 'system', database: 'database', disk: 'disk', cloud: 'cloud', internet: 'internet' }

export function styleArchitecture(context) {
  const { root, theme, db, blocks, element } = context
  const size = db.getConfigField('iconSize')
  const tones = { server: theme.accent, database: theme.violet, disk: theme.result, internet: theme.warning }
  const services = new Map()
  for (const { id, icon, iconText, title } of db.getServices()) {
    const el = root.querySelector('#' + CSS.escape(root.id + '-service-' + id))
    const tone = tones[icon] ?? theme.muted
    services.set(id, tone)
    blocks.push([el, tone])
    el.replaceChildren(element('rect', { width: size, height: size, class: 'mf-tile-box' }), cardFace(context,
      { x: 0, y: 0, width: size, height: size }, `<span class="mf-tile"><i data-icon="${serviceIcons[icon] ?? 'element'}"></i>` +
        `<span class="mf-title">${plain(title ?? iconText)}</span></span>`, tone))
    el.style.setProperty('--tone', tone)
  }
  styleArchitectureGroups(context)
  const edges = root.querySelectorAll('.architecture-edges > g')
  db.getEdges().forEach((edge, i) => {
    if (!edges[i]) return
    const tone = theme.family ? theme.line : services.get(edge.rhsId) ?? theme.line
    edges[i].style.setProperty('--tone', tone)
    for (const arrow of edges[i].querySelectorAll('.arrow')) arrow.remove()
    const line = edges[i].querySelector('path')
    if (edge.lhsInto) line.setAttribute('marker-start', arrowhead(context, tone))
    if (edge.rhsInto) line.setAttribute('marker-end', arrowhead(context, tone))
  })
}

export function styleArchitectureGroups(context) {
  const { root, db, theme, colors, element } = context
  db.getGroups().forEach(({ id, icon }, i) => {
    const box = root.querySelector('#' + CSS.escape(root.id + '-group-' + id))
    if (!box) return
    const tone = colors[i % colors.length]
    box.style.cssText = `stroke:${mix(tone, theme.border, .55)};stroke-dasharray:none;fill:${tone};fill-opacity:${theme.mode === 'dark' ? .09 : .05}`
    box.setAttribute('rx', theme.family ? 5 : 16)
    const label = box.nextElementSibling
    if (label?.localName !== 'g') return
    const mark = icon && label.querySelector('svg')
    const own = mark && serviceIcons[icon] && iconSvg(serviceIcons[icon], element)
    if (own) {
      own.setAttribute('width', 20)
      own.setAttribute('height', 20)
      own.setAttribute('x', 8)
      own.setAttribute('y', 7)
      mark.replaceWith(own)
    }
    if (!mark) label.firstElementChild?.setAttribute('transform',
      `translate(${box.x.baseVal.value + 12},${box.y.baseVal.value + 7})`)
    const ink = groupTitle(context, box, tone, label)
    if (own) own.style.color = ink
    for (const text of label.querySelectorAll('text, tspan')) text.style.fill = ink
  })
}

// Color blocks by row and use the destination block's color for each connection.
export function styleBlocks(context) {
  const { root, theme, db, blocks, element, colors } = context
  const rows = new Map(), tones = new Map()
  const color = (el, id) => {
    const shape = el.querySelector(':scope > .label-container, :scope > .outer-path')
    const moves = el.transform.baseVal
    const row = moves.numberOfItems ? Math.round(moves.getItem(0).matrix.f) : 0
    if (!rows.has(row)) rows.set(row, rows.size)
    const tone = colors[rows.get(row) % colors.length]
    tones.set(id, tone)
    el.style.setProperty('--tone', tone)
    return { shape, tone }
  }
  for (const block of db.getBlocksFlat()) {
    const el = root.querySelector('#' + CSS.escape(root.id + '-' + block.id))
    if (!el || block.type === 'space' || block.type === 'composite') continue
    const { shape, tone } = color(el, block.id)
    blocks.push([el, tone])
    if (!shape || shape.style.fill || shape.style.stroke || shape.querySelector('[style*="fill:"], [style*="stroke:"]')) continue
    if (shape.localName !== 'rect') continue
    el.classList.add('mf-node')
    if (theme.family) shape.after(element('rect', { x: shape.getAttribute('x'), y: shape.getAttribute('y'),
      width: 4, height: shape.getAttribute('height'), class: 'mf-side' }))
  }
  for (const area of root.querySelectorAll('.composite, .cluster')) area.style.setProperty('--tone', colors[0])
  const lines = root.querySelectorAll('path.flowchart-link')
  db.getEdges().filter(({ start, end }) => tones.has(start) && tones.has(end)).forEach((edge, i) => {
    const line = lines[i]
    if (!line) return
    const tone = theme.family ? theme.line : tones.get(edge.end) ?? theme.accent
    line.style.stroke = tone
    for (const end of ['marker-start', 'marker-end']) {
      if (/pointEnd|pointStart/.test(line.getAttribute(end))) line.setAttribute(end, arrowhead(context, tone))
    }
  })
}

// Show the card count beside each Kanban column name and mark each card with its column color.
export function styleKanban({ root, theme, element, data, blocks }) {
  for (const node of data.nodes) {
    const el = root.querySelector('#' + CSS.escape(node.domId))
    const box = el.querySelector(':scope > rect')
    el.style.setProperty('--tone', node.tone)
    if (node.isGroup) {
      const label = el.querySelector('.cluster-label')
      label.setAttribute('transform', `translate(${Number(box.getAttribute('x')) + 14}, ${box.getAttribute('y')})`)
      continue
    }
    blocks.push([el, node.tone])
    if (node.look === 'handDrawn') continue
    if (theme.family) box.after(element('rect', { x: box.getAttribute('x'), y: box.getAttribute('y'), width: 4,
      height: box.getAttribute('height'), class: 'mf-side' }))
  }
}
