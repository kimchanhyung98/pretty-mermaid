import { flowStroke, laneColors, role } from '../../assets/themes/roles.mjs'
import { cardLabel, escape, shapeLabel, splitLabel } from '../../assets/themes/card.mjs'
import { offset } from '../../assets/themes/flowchart.mjs'

// Mermaid sizes shapes and spacing from label dimensions.
// Replace labels before layout to reserve the same space as the card view.
const boxes = new Set(['squareRect', 'rect', 'proc', 'process', 'rectangle'])
const shapes = {
  database: ['cylinder', 'cyl', 'db', 'database', 'datastore', 'data-store', 'h-cyl', 'das', 'horizontal-cylinder',
    'lin-cyl', 'disk', 'lined-cylinder', 'bow-rect', 'stored-data', 'bow-tie-rectangle', 'win-pane', 'internal-storage', 'window-pane'],
  participant: ['subroutine', 'fr-rect', 'subprocess', 'subproc', 'framed-rectangle', 'st-rect', 'procs', 'processes', 'stacked-rectangle'],
  source: ['doc', 'document', 'docs', 'documents', 'st-doc', 'stacked-document', 'lin-doc', 'lined-document', 'tag-doc', 'tagged-document'],
  point: ['stadium', 'terminal', 'pill'],
}
const shapeIcons = new Map(Object.entries(shapes).flatMap(([icon, names]) => names.map(name => [name, icon])))

const custom = node => [node.cssStyles, node.cssCompiledStyles].flat().some(style => /^\s*(fill|stroke|color)\s*:/.test(style ?? ''))

function groupTones(data, theme) {
  const colors = laneColors(theme)
  // Mermaid returns groups in reverse declaration order.
  const groups = data.nodes.filter(node => node.isGroup).reverse()
  groups.forEach((group, i) => { group.tone = colors[i % colors.length] })
}

function colorEdges(data, theme, flow = false) {
  const nodes = new Map(data.nodes.map(node => [node.id, node]))
  for (const edge of data.edges) {
    const styles = [edge.style, edge.cssCompiledStyles].flat().filter(Boolean)
    if (styles.some(style => /(^|;)\s*stroke\s*:/.test(style)) || edge.look === 'handDrawn') continue
    const target = nodes.get(edge.end)
    edge.tone = flow ? flowStroke(theme, target?.kind, edge.type === 'arrow_open', edge.thickness === 'thick')
      : theme.family === 'explorer' ? edge.thickness === 'thick' ? theme.warning : theme.line
      : theme.family === 'linework' ? target?.kind === 'issue' ? theme.error : theme.line : target?.tone ?? theme.accent
    // Pass the line color as a style so Mermaid creates matching arrowheads.
    edge.style = [...[edge.style].flat().filter(Boolean), 'stroke:' + edge.tone]
  }
}

function flowchartCards(data, theme) {
  const groups = new Map(data.nodes.filter(node => node.isGroup).map(group => [group.id, group]))
  for (const node of data.nodes) {
    if (node.isGroup || node.look === 'handDrawn' || typeof node.label !== 'string' || /\$\$/.test(node.label) ||
        node.icon || node.img) continue
    const fields = splitLabel(node.label, escape(node.id))
    node.rounded = ['rounded', 'round', 'event'].includes(node.shape)
    const box = boxes.has(node.shape) || node.rounded, decision = /^(diam|decision|question)/.test(node.shape)
    const { kind, color } = role({ role: fields.name || (decision ? '조건' : '작업') }, theme)
    const group = groups.get(node.parentId)
    node.kind = kind
    node.tone = fields.name || decision ? color : group?.tone ?? color
    node.custom = custom(node)
    if (box) {
      node.card = true
      node.label = cardLabel(node, { ...fields, icon: kind }, theme)
      Object.assign(node, { shape: 'squareRect', padding: 0, wrappingWidth: 250 })
    } else {
      node.label = shapeLabel({ ...fields, icon: fields.name || decision ? kind : shapeIcons.get(node.shape) }, theme)
    }
  }
  colorEdges(data, theme, true)
}

function stateCards(data, theme) {
  const groups = new Map(data.nodes.filter(node => node.isGroup).map(group => [group.id, group]))
  const colors = laneColors(theme)
  let index = 0
  for (const node of data.nodes) {
    if (node.isGroup || node.look === 'handDrawn' || !['rect', 'rectWithTitle'].includes(node.shape)) continue
    const [title, ...notes] = [node.label].flat()
    if (typeof title !== 'string' || /\$\$/.test(title)) continue
    const fields = notes.length ? { name: '', title, note: notes.join('<br>') } : splitLabel(title, escape(node.id))
    node.kind = 'state'
    node.tone = groups.get(node.parentId)?.tone ?? colors[index++ % colors.length]
    node.custom = custom(node)
    node.card = true
    node.label = cardLabel(node, { ...fields, icon: fields.name ? role({ role: fields.name }, theme).kind : 'state' }, theme)
    Object.assign(node, { shape: 'squareRect', padding: 0, wrappingWidth: 250, rx: 0, ry: 0 })
  }
  colorEdges(data, theme)
}

const generic = text => escape(text).replace(/~([^~]+)~/g, '&lt;$1&gt;')
const cells = values => values.map((value, i) =>
  `<span class="mf-cell${i ? '' : ' mf-first'}${i === values.length - 1 ? ' mf-last' : ''}">${value}</span>`).join('')

// Draw each class, entity, or requirement as a single card with a table below its name.
function tableCards(type, data, theme) {
  const colors = laneColors(theme)
  let index = 0
  data.nodes = data.nodes.map(node => {
    const read = { classBox: classTable, erBox: entityTable, requirementBox: requirementTable }[node.shape]
    if (!read || node.look === 'handDrawn') return node
    const { name, title, sections, icon } = read(node)
    if (/\$\$/.test(title)) return node
    const tables = sections.filter(rows => rows.length).map(rows =>
      `<span class="mf-rows mf-columns-${rows[0].length}">${rows.map(cells).join('')}</span>`).join('')
    const card = { ...node, tone: colors[index++ % colors.length], card: true, custom: custom(node),
      shape: 'squareRect', padding: 0, wrappingWidth: 440, rx: 0, ry: 0, labelType: 'markdown',
      cssStyles: [node.cssStyles, node.styles].flat().filter(Boolean) }
    card.label = cardLabel(card, { name, title, icon, tables }, theme)
    return card
  })
  colorEdges(data, theme)
}

function classTable(node) {
  const row = member => {
    const { displayText, cssStyle } = member.getDisplayDetails()
    const sign = member.visibility
    return [(sign ? `<span class="mf-sign">${escape(sign)}</span>` : '') +
      `<span${cssStyle ? ` class="mf-${cssStyle.includes('italic') ? 'abstract' : 'static'}"` : ''}>${escape(displayText.slice(sign.length))}</span>`]
  }
  return { name: escape(node.annotations[0] ?? ''), title: node.text, icon: 'class',
    sections: [node.members.map(row), node.methods.map(row)] }
}

function entityTable(node) {
  const keys = node.attributes.some(({ keys }) => keys.length), comments = node.attributes.some(({ comment }) => comment)
  return { title: generic(node.alias || node.label), icon: 'entity', sections: [node.attributes.map(row => [
    `<span class="mf-type">${generic(row.type)}</span>`, generic(row.name),
    ...(keys ? [row.keys.map(key => `<span class="mf-key">${key}</span>`).join('')] : []),
    ...(comments ? [`<span class="mf-type">${escape(row.comment ?? '')}</span>`] : []),
  ])] }
}

function requirementTable(node) {
  const requirement = 'verifyMethod' in node
  const rows = requirement ? [['ID', node.requirementId], ['Text', node.text], ['Risk', node.risk], ['Verification', node.verifyMethod]]
    : [['Type', node.type], ['Doc Ref', node.docRef]]
  return { name: requirement ? node.type : 'Element', title: node.name, icon: requirement ? 'requirement' : 'element',
    sections: [rows.filter(([, value]) => value).map(([key, value]) => [`<span class="mf-type">${key}</span>`, value])] }
}

// Blocks have only a name, so center the icon and title.
function blockCards(blocks, theme) {
  for (const block of blocks) {
    if (block.type === 'composite') blockCards(block.children, theme)
    else if (block.label && !['space', 'block_arrow'].includes(block.type)) {
      // Show only the name in circles, diamonds, and hexagons because their interiors are narrow.
      const icon = ['circle', 'doublecircle', 'diamond', 'hexagon'].includes(block.type) ? undefined : block.type === 'cylinder' ? 'database' : 'element'
      block.label = shapeLabel({ title: block.label, icon }, theme)
    }
  }
}

const priorities = { 'Very High': 'error', High: 'warning', Low: 'accent', 'Very Low': 'muted' }

// Show Kanban priority, ID, and assignee inside the card.
function kanbanCards(data, theme) {
  const colors = laneColors(theme)
  const groups = data.nodes.filter(node => node.isGroup)
  groups.forEach((group, i) => {
    const name = group.label
    group.tone = /완료|끝|\bdone\b/i.test(name) ? theme.result : /진행|\b(doing|in progress)\b/i.test(name) ? theme.accent
      : /할\s*일|대기|\b(to\s*do|backlog)\b/i.test(name) ? theme.warning : colors[i % colors.length]
    group.label = `<span class="mf-column">${name}<b>${data.nodes.filter(({ parentId }) => parentId === group.id).length}</b></span>`
  })
  for (const node of data.nodes) {
    if (node.isGroup || node.look === 'handDrawn') continue
    const group = groups.find(({ id }) => id === node.parentId)
    node.tone = group.tone
    node.useHtmlLabels = true
    const priority = priorities[node.priority]
    const tag = priority && `<span class="mf-key mf-${priority}">${node.priority}</span>`
    const ticket = node.ticket && !data.config.kanban?.ticketBaseUrl && `<span class="mf-id">${escape(node.ticket)}</span>`
    const owner = node.assigned && `<span class="mf-owner"><i data-icon="actor"></i>${escape(node.assigned)}</span>`
    node.label = '<span class="mf-item">' + (tag || ticket ? `<span class="mf-meta">${tag || '<span></span>'}${ticket || ''}</span>` : '') +
      `<span class="mf-title">${node.label}</span>${owner || ''}</span>`
    if (ticket) node.ticket = undefined
    node.assigned = node.priority = undefined
  }
}

export function prepareNodes(type, data, theme) {
  // Identify C4 people by role and icon before layout so arrows meet the card edges.
  if (type === 'c4') {
    for (const shape of data) {
      if (/^(external_)?person$/.test(shape.typeC4Shape.text) && !shape.shape && !shape.sprite && !shape.tags) {
        shape.shape = 'box'
      }
    }
    return
  }
  if (type === 'block') return blockCards(data, theme)
  if (type === 'kanban') return kanbanCards(data, theme)
  // Sources that specify SVG text cannot contain HTML cards.
  const { htmlLabels, flowchart } = data.config
  groupTones(data, theme)
  if ((htmlLabels ?? flowchart?.htmlLabels) === false) return
  if (type.startsWith('flowchart') || type === 'swimlane') flowchartCards(data, theme)
  else if (['class', 'classDiagram', 'er', 'requirement'].includes(type)) tableCards(type, data, theme)
  else if (type === 'stateDiagram' || type === 'state') stateCards(data, theme)
}

const shapeOf = el => el.querySelector(':scope > .label-container, :scope > .outer-path')

// Extend lines through the gap next to a folder tab until they meet the card body.
function joinTab(root, el, shape, tab, cut, id, edges) {
  const [nx, ny] = offset(root, el)
  const left = nx + Number(shape.getAttribute('x')), top = ny + Number(shape.getAttribute('y')) - cut
  const right = left + Number(shape.getAttribute('width'))
  for (const edge of edges) for (const start of [true, false]) {
    if (edge[start ? 'start' : 'end'] !== id) continue
    const path = root.querySelector(`path[data-id="${CSS.escape(edge.id)}"]`)
    if (!path) continue
    const [px, py] = offset(root, path), { x, y } = path.getPointAtLength(start ? 0 : path.getTotalLength())
    if (x + px < left + tab.offsetWidth || x + px > right + 6 || y + py < top - 8 || y + py >= top + cut) continue
    const joint = `${x} ${top + cut - py + (x + px > right - 5 ? 5 : start ? 0 : -4)}`
    const d = path.getAttribute('d')
    path.setAttribute('d', start ? `M${joint} L${d.trim().slice(1)}` : `${d} L${joint}`)
  }
}

// Move hidden cardinality labels to the nearer side of the card.
function freeTerminals(root) {
  const scale = root.viewBox.baseVal.width / root.getBoundingClientRect().width
  const cards = Array.from(root.querySelectorAll('.node'), card => card.getBoundingClientRect())
  for (const label of root.querySelectorAll('.edgeTerminals')) {
    const box = label.getBoundingClientRect()
    const card = cards.find(card => card.left < box.right && card.right > box.left && card.top < box.bottom && card.bottom > box.top)
    if (!card) continue
    const dx = box.x + box.right < card.x + card.right ? card.left - box.right - 4 : card.right - box.left + 4
    const dy = box.y + box.bottom < card.y + card.bottom ? card.top - box.bottom - 4 : card.bottom - box.top + 4
    const move = Math.abs(dx) < Math.abs(dy) ? [dx * scale, 0] : [0, dy * scale]
    label.setAttribute('transform', `translate(${move}) ` + label.getAttribute('transform'))
  }
}

// Apply role colors, icons, and card borders after layout.
export function finishNodes({ root, theme, element, data, blocks, diagramType }) {
  const { family } = theme
  // Default markers grow with line width and can cover relationship labels.
  if (diagramType === 'requirement') {
    for (const marker of root.querySelectorAll('marker')) marker.setAttribute('markerUnits', 'userSpaceOnUse')
  }
  // Mermaid applies edge colors only to the outlines of filled circular endpoints.
  for (const circle of root.querySelectorAll('marker[class*="flowchart"] circle[stroke]')) {
    circle.style.fill = circle.getAttribute('stroke')
  }
  for (const node of data.nodes) {
    const el = node.tone && node.domId && !node.isGroup && root.querySelector('#' + CSS.escape(node.domId))
    if (!el) continue
    blocks.push([el, node.tone])
    el.style.setProperty('--tone', !node.custom && el.classList.contains('off') ? theme.muted : node.tone)
    if (node.rounded && !node.custom) el.classList.add('mf-rounded')
    if (node.custom) el.classList.add('mf-custom')
    if (!node.card) continue
    el.classList.add('mf-node')
    const shape = shapeOf(el)
    if (shape?.localName !== 'rect') continue
    if (family !== 'explorer') continue
    const tab = el.querySelector('.mf-tab')
    const height = Number(shape.getAttribute('height')), top = Number(shape.getAttribute('y'))
    const cut = tab ? 21 : 0
    shape.setAttribute('y', top + cut)
    shape.setAttribute('height', height - cut)
    if (!node.custom) shape.after(element('rect', { x: shape.getAttribute('x'), y: top + cut, width: 4, height: height - cut,
      class: 'mf-stripe' }))
    if (tab) joinTab(root, el, shape, tab, cut, node.id, data.edges)
  }
  freeTerminals(root)
  for (const edge of data.edges) {
    if (!edge.tone) continue
    const label = root.querySelector(`.edgeLabel > .label[data-id="${CSS.escape(edge.id)}"]`)
    if (label && family !== 'explorer') label.style.setProperty('--tone', edge.tone)
  }
}

const readers = { block: 'getBlocks', c4: 'getC4ShapeArray' }
let change
const hooked = new WeakSet()

// Keep transformations from the previous theme out of the original comparison view.
export function resetNodes() {
  change = undefined
}

// Intercept each diagram type's node and edge accessors to adjust content before rendering.
// Install the hooks once and follow the latest request to avoid stacking changes during rapid theme switches.
export async function changeNodes(source, apply) {
  // Apply source settings needed for parsing first, including the default branch name.
  await mermaid.parse(source)
  const { type, db } = await mermaid.mermaidAPI.getDiagramFromText(source)
  const name = readers[type] ?? 'getData'
  let owner = db
  while (owner && !Object.hasOwn(owner, name)) owner = Object.getPrototypeOf(owner)
  if (!owner) return db
  change = data => apply(type, data, db)
  if (hooked.has(owner)) return db
  const read = owner[name]
  owner[name] = function (...values) {
    const data = read.apply(this, values)
    change?.(data)
    return data
  }
  hooked.add(owner)
  return db
}
