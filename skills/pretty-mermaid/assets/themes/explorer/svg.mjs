import { styleArchitectureGroups } from '../system.mjs'

// Remove only the solid background from built-in Mermaid icons, preserving symbols and groups.
function tintIcon(icon, color) {
  icon.querySelector('rect[width="80"][height="80"]')?.remove()
  for (const shape of icon.querySelectorAll('[style]')) {
    shape.setAttribute('style', shape.getAttribute('style').replace(/#fff\b/gi, color))
  }
}

// Rewrap long names to fit the group alongside the card body.
function fitServiceTitle(title, size, ctx) {
  const widthOf = text => ctx.measureText(text).width
  const lines = []
  let font = 12
  let step = 15
  while (title) {
    ctx.font = `700 ${font}px system-ui, sans-serif`
    step = font * 1.25
    lines.length = 0
    let line = ''
    for (const word of title.split(/\s+/)) {
      if (line && widthOf(line + ' ' + word) > size - 16) {
        lines.push(line)
        line = ''
      }
      if (line) line += ' '
      for (const char of word) {
        if (widthOf(line + char) > size - 16) {
          lines.push(line)
          line = ''
        }
        line += char
      }
    }
    if (line) lines.push(line)
    if (lines.length * step <= size - 6 || font <= 1) break
    font *= .9
  }
  const width = Math.ceil(Math.max(0, ...lines.map(widthOf))) + 16
  return { lines, font, step, width }
}

export function styleExplorerServices(context) {
  const { root, db, theme, element, blocks } = context
  const size = db.getConfigField('iconSize')
  const tones = new Map([['server', theme.accent], ['database', theme.violet], ['disk', theme.result]])
  styleArchitectureGroups(context)
  const style = element('style', {})
  style.textContent = `
      #mermaidDiagram .architecture-service .folder-tab {fill:${theme.tabInk};font:700 12px system-ui,sans-serif}
      #mermaidDiagram .node-icon-text > div {color:${theme.fg}}`
  root.append(style)
  const ctx = document.createElement('canvas').getContext('2d')
  // Anchor the top connection and use the original label space below for the third line and beyond.
  const bounds = new Map()
  for (const { id, icon, iconText, title } of db.getServices()) {
    const node = root.querySelector('#' + CSS.escape(root.id + '-service-' + id))
    const color = tones.get(icon) ?? theme.muted
    blocks.push([node, color])
    const { lines, font, step, width } = fitServiceTitle(title, size, ctx)
    if (title) node.firstElementChild.remove()
    const top = lines.length && (icon || iconText) ? 6 + step * lines.length : 0
    const side = size - Math.min(top, size * .38)
    bounds.set(id, { center: top + side / 2, extra: top + side - size })
    const body = node.lastElementChild
    const symbol = body.querySelector('svg')
    if (symbol) tintIcon(symbol, color)
    body.querySelector('path.node-bkg')?.remove()
    body.setAttribute('transform', `translate(${(size-side)/2 + 2},${top}) scale(${side/size})`)
    node.prepend(element('rect', { y: top, width: size, height: side, fill: theme.surface, stroke: theme.border }),
      element('rect', { y: top, width: 4, height: side, fill: color }))
    if (!lines.length) continue
    // For a service without an icon, the name forms the body.
    if (top) {
      const w = Math.max(size / 2 + 9, width)
      node.append(element('path', { d: `M0 ${top}V4Q0 0 4 0H${w-4}Q${w} 0 ${w} 4V${top}Z`, fill: color }))
    }
    lines.forEach((line, i) => {
      const caption = element('text', top ? { x: 8, y: 3 + font + step * i, class: 'folder-tab' }
        : { x: size/2, y: (size - step*lines.length)/2 + font + step*i, 'text-anchor': 'middle',
          style: `fill:${theme.fg};font:700 12px system-ui,sans-serif` })
      caption.style.fontSize = font + 'px'
      caption.textContent = line
      node.append(caption)
    })
  }
  alignServiceEdges(root, db, size, bounds)
}

function alignServiceEdges(root, db, size, bounds) {
  // Mermaid draws the source arrowhead before the target arrowhead.
  const edges = root.querySelectorAll('.architecture-edges > g')
  db.getEdges().forEach((edge, i) => {
    const a = !edge.lhsGroup && bounds.get(edge.lhsId)
    const b = !edge.rhsGroup && bounds.get(edge.rhsId)
    const arrows = edges[i]?.querySelectorAll('.arrow')
    if (a && b && 'LR'.includes(edge.lhsDir) && 'LR'.includes(edge.rhsDir)) {
      // Center the label between the two bodies and adjust endpoints and arrowheads separately.
      edges[i].setAttribute('transform', `translate(0,${(a.center + b.center - size)/2})`)
      const dy = (a.center - b.center)/2
      if (dy) {
        const path = edges[i].querySelector('path.edge')
        const start = path.getPointAtLength(0)
        const end = path.getPointAtLength(path.getTotalLength())
        const mid = (start.x + end.x)/2
        path.setAttribute('d', `M${start.x},${start.y + dy} C${mid},${start.y + dy} ${mid},${end.y - dy} ${end.x},${end.y - dy}`)
        if (edge.lhsInto) arrows[0].transform.baseVal.getItem(0).matrix.f += dy
        if (edge.rhsInto) arrows[arrows.length - 1].transform.baseVal.getItem(0).matrix.f -= dy
      }
    }
    if (edge.lhsDir === 'B' && edge.lhsInto && a?.extra) {
      arrows[0].transform.baseVal.getItem(0).matrix.f += a.extra
    }
    if (edge.rhsDir === 'B' && edge.rhsInto && b?.extra) {
      arrows[arrows.length - 1].transform.baseVal.getItem(0).matrix.f += b.extra
    }
  })
}
