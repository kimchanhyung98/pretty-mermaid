import { radius } from './card.mjs'
import { mix } from './colors.mjs'

export const flowchartCSS = `
  .cluster-label .nodeLabel {font-size:14px;font-weight:700}
  .edgeLabel p {font-size:13px;font-weight:600}
  .flowchart-link.edge-thickness-normal, .transition {stroke-width:2px}
  .flowchart-link.edge-thickness-thick {stroke-width:3px}
`

// Nested groups use different coordinate systems for nodes and borders.
export function offset(root, el) {
  let x = 0, y = 0
  for (let g = el; g && g !== root; g = g.parentElement) {
    const move = /translate\(\s*(-?[\d.]+)[\s,]+(-?[\d.]+)/.exec(g.getAttribute('transform') ?? '')
    if (move) { x += Number(move[1]); y += Number(move[2]) }
  }
  return [x, y]
}

const number = (el, ...keys) => keys.map(key => Number(el.getAttribute(key)))

// Round only the top or left corners of the title strip.
function band(x, y, width, height, r, vertical) {
  return vertical
    ? `M${x + width} ${y} H${x + r} q${-r} 0 ${-r} ${r} V${y + height - r} q0 ${r} ${r} ${r} H${x + width} Z`
    : `M${x} ${y + height} V${y + r} q0 ${-r} ${r} ${-r} H${x + width - r} q${r} 0 ${r} ${r} V${y + height} Z`
}

const inkText = (label, ink) => {
  for (const el of label.querySelectorAll('span.nodeLabel, text, tspan')) {
    if (!el.style.color && !el.style.fill) el.style.color = el.style.fill = ink
  }
}

const styled = box => box.style.fill || box.style.stroke

// Inset adjacent lanes slightly to distinguish the groups.
function styleLane({ theme, element }, cluster, color) {
  const [title, body] = ['.swimlane-title', '.swimlane-body'].map(name => cluster.querySelector(':scope > rect' + name))
  if (!title || !body || styled(title)) return
  const [tx, ty, tw, th] = number(title, 'x', 'y', 'width', 'height')
  const [bx, by, bw, bh] = number(body, 'x', 'y', 'width', 'height')
  const vertical = by === ty
  const x = Math.min(tx, bx) + 3, y = Math.min(ty, by) + 3
  const width = (vertical ? tw + bw : tw) - 6, height = (vertical ? th : th + bh) - 6
  const r = radius(theme)
  const filled = !!theme.family
  title.replaceWith(element('path', { d: band(x, y, vertical ? tw : width, vertical ? height : th, r, vertical),
    style: `fill:${filled ? color : mix(color, theme.surface, theme.mode === 'dark' ? .26 : .14)};stroke:none` }))
  for (const [key, value] of Object.entries({ x, y, width, height, rx: r })) body.setAttribute(key, value)
  body.setAttribute('style', `fill:${color};fill-opacity:${theme.mode === 'dark' ? .09 : .05};stroke:${mix(color, theme.border, .55)}`)
  inkText(cluster, filled ? theme.tabInk ?? theme.bg : theme.fg)
}

export function styleGroups(context) {
  if (!context.data) return
  const { root, theme, element, data } = context
  const linework = theme.family === 'linework', folder = theme.family === 'explorer'
  const groups = []
  for (const { tone, id, domId } of data.nodes) {
    // Swimlane IDs omit the diagram name prefix.
    const cluster = [domId, id, root.id + '-' + id].filter(Boolean).map(name => root.querySelector(`#${CSS.escape(name)}:is(.cluster, .statediagram-cluster)`)).find(Boolean)
    if (!cluster) continue
    if (cluster.classList.contains('swimlane')) { styleLane(context, cluster, tone); continue }
    // State diagram groups use separate outer and inner boxes.
    const box = cluster.querySelector(':scope > rect, :scope > g > rect.outer')
    cluster.querySelector(':scope > rect.inner')?.remove()
    if (!box) continue
    const [x, y, width, height] = number(box, 'x', 'y', 'width', 'height')
    const [dx, dy] = offset(root, cluster)
    groups.push({ cluster, box, x, y, width, left: x + dx, top: y + dy, right: x + dx + width, styled: styled(box), color: tone })
  }
  for (const { cluster, box, x, y, width, left, top, right, styled, color } of groups) {
    if (!styled) {
      box.style.stroke = linework ? color : mix(color, theme.border, .55)
      box.style.fill = color
      box.style.fillOpacity = theme.mode === 'dark' ? .09 : .05
      box.setAttribute('rx', radius(theme, 16))
    }
    const label = cluster.querySelector('.cluster-label')
    if (!label?.textContent.trim()) continue
    const text = label.querySelector('foreignObject')
    const h = text?.height.baseVal.value || 24
    const w = text?.width.baseVal.value ?? Math.max(0, width - 8)
    const pad = Math.max(0, Math.min(12, (width - w) / 2))
    const inner = groups.filter(g => g.left > left && g.left < right && g.top > top)
    const height = Math.min(Math.max(30, h + 6), ...inner.map(g => g.top - top))
    label.setAttribute('transform', `translate(${x + pad}, ${y + (height - h) / 2})`)
    if (styled) continue
    if (linework) box.after(element('path', { d: band(x, y, width, height, 5), fill: color }))
    // Draw labels over incoming lines that may cross the titles of narrow groups.
    const fill = theme.family ? color : mix(color, theme.bg, theme.mode === 'dark' ? .24 : .12)
    const inset = theme.family ? 0 : Math.min(pad, 4)
    label.prepend(element('rect', { x: inset - pad, y: inset - (height - h) / 2,
      width: w + (pad - inset) * 2, height: height - inset * 2, rx: theme.family ? 3 : 12,
      style: `fill:${fill};stroke:none` }))
    inkText(label, linework ? theme.bg : folder ? theme.tabInk : color)
    cluster.closest('g.root')?.append(label)
  }
}
