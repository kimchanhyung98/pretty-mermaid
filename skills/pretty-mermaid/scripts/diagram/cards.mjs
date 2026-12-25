import { translate } from '../../assets/lang.mjs'
import { splitLabel } from '../../assets/themes/card.mjs'

const text = s => s.trim().replace(/<br\s*\/?>/gi, '\n')
// Mermaid substitutes ﬂ°…¶ß for character codes. Use its native renderer for those, formulas, and icons.
const rich = s => /<\/?[a-z][^>]*>|&(?:#\d+|\w+);|ﬂ°|\$\$[\s\S]+?\$\$|fa[bklrs]?:fa-[\w-]+/i.test(text(s))

function card(label, role, id) {
  if (!label || rich(label)) return
  const { name, title, note } = splitLabel(text(label), id)
  return { role: name || role, hasTab: !!name, title, note }
}

// Delegate the full diagram to Mermaid when cards cannot preserve a shape, style, or connection.
function flow(db, t) {
  const links = db.getEdges()
  if (db.getSubGraphs().length || db.getClasses().size || links.defaultStyle || links.defaultInterpolate) return
  const nodes = [], edges = []
  for (const v of db.getVertices().values()) {
    if ((v.type && v.type !== 'square') || v.labelType === 'markdown' ||
        v.icon || v.img || v.link || v.haveCallback || v.styles.length || db.getTooltip(v.id) ||
        v.classes.some(c => c !== 'hit' && c !== 'off')) return
    const data = card(v.text, t('작업', 'Task'), v.id)
    if (!data) return
    nodes.push({ id: v.id, type: 'card', data: { ...data, hit: v.classes.includes('hit'), off: v.classes.includes('off') } })
  }
  const pairs = new Set()
  for (const e of links) {
    const pair = JSON.stringify([e.start, e.end].sort())
    if (!['arrow_point', 'arrow_open'].includes(e.type) || e.stroke === 'invisible' ||
        e.start === e.end || pairs.has(pair) || e.length > 1 || e.style?.length || e.interpolate ||
        e.classes?.length || e.animate || e.animation || e.labelType === 'markdown' || rich(e.text)) return
    pairs.add(pair)
    edges.push({ id: e.id, source: e.start, target: e.end, label: text(e.text), open: e.type === 'arrow_open',
      thick: e.stroke === 'thick', dotted: e.stroke === 'dotted' })
  }
  if (nodes.length) return { type: 'flowchart', nodes, edges, direction: db.getDirection() }
}

function sequence(db, t) {
  if (db.getDiagramTitle() || db.getBoxes().length || db.getCreatedActors().size || db.getDestroyedActors().size) return
  const nodes = [], events = [], edges = []
  for (const [id, a] of db.getActors()) {
    if (!['actor', 'participant'].includes(a.type) || Object.keys(a.links).length || Object.keys(a.properties).length) return
    const data = card(a.description || id, a.type === 'actor' ? t('액터', 'Actor') : t('참여자', 'Participant'), id)
    if (!data) return
    nodes.push({ id, type: 'lane', data: { ...data, lane: nodes.length } })
  }
  const line = db.LINETYPE
  let branch = false, rect = false
  for (const { type, from, to, message, activate, centralConnection } of db.getMessages()) {
    if (type === line.SOLID || type === line.DOTTED) {
      if (activate || centralConnection || typeof message !== 'string' || rich(message)) return
      const id = 'message-' + (edges.length + 1)
      events.push({ kind: 'message', index: edges.length })
      edges.push({ id, source: from, target: to, label: text(message), dotted: type === line.DOTTED })
    } else {
      const kind = ['ALT_START', 'ALT_ELSE', 'ALT_END', 'RECT_START', 'RECT_END'].find(k => type === line[k])
      if (!kind || (kind === 'ALT_START' && branch) || (kind === 'RECT_START' && rect)) return
      if (kind === 'ALT_START') branch = true
      if (kind === 'ALT_END') branch = false
      if (kind === 'RECT_START') {
        if (!CSS.supports('background-color', message)) return
        rect = true
      }
      if (kind === 'RECT_END') rect = false
      if (message && rich(message)) return
      events.push({ kind, label: text(message || '') })
    }
  }
  if (nodes.length && edges.length) return { type: 'sequence', nodes, edges, events }
}

export async function cardDiagram(source, lang) {
  // Let the native renderer interpret explicit source settings and titles.
  if (!/^---|^\s*%%\s*\{/m.test(source) && /^(?:\s*%%[^\n]*\n)*\s*(flowchart|graph|sequenceDiagram)(?=\s|$)/.test(source)) {
    const { type, db } = await mermaid.mermaidAPI.getDiagramFromText(source)
    const t = translate(lang)
    const graph = type === 'sequence' ? sequence(db, t) : type.startsWith('flowchart') && flow(db, t)
    if (graph) return { ...graph, title: db.getAccTitle(), description: db.getAccDescription() }
  }
}
