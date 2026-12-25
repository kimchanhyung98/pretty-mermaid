import { radius } from './card.mjs'
import { laneColors } from './roles.mjs'

// Number anchors depend on call direction and nesting depth.
// Move only numbers that touch an activation bar in screen coordinates to its left.
export function styleZen({ root, element }) {
  const style = element('style', {})
  style.textContent = `
    text[class] {font-family:system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif}
    .frame-title {font-size:20px;font-weight:700;transform:translateX(9px)}
    .message-label, .return-label {font-size:13px;font-weight:550;transform:translateY(-3px)}
    .comment-text {font-size:13px;transform:translate(6px,-3px)}
    .seq-number {font-size:12px;font-weight:600}
    .message > .seq-number, .return > .seq-number {transform:translateY(-3px)}
  `
  root.append(style)
  const frame = root.getBoundingClientRect()
  const view = root.viewBox.baseVal
  const scale = view.width / frame.width
  const bars = Array.from(root.querySelectorAll('.occurrence'), el => el.getBoundingClientRect())
  const calls = Array.from(root.querySelectorAll('.self-call .message-label'), el => el.getBoundingClientRect())
  const labels = Array.from(root.querySelectorAll('.seq-number, .frame-title, .comment-text'), el => [el, el.getBoundingClientRect()])
  let left = 0, right = view.width
  for (const [el, box] of labels) {
    let dx = 0
    if (el.matches('.seq-number')) {
      for (const bar of bars) {
        if (bar.bottom < box.top || bar.top > box.bottom || bar.right < box.left || bar.left > box.right) continue
        dx = Math.min(dx, (bar.left - box.right) * scale - 5)
      }
      if (dx) el.x.baseVal.getItem(0).value += dx
    }
    left = Math.min(left, (box.left - frame.left) * scale + dx - 8)
    right = Math.max(right, (box.right - frame.left) * scale + dx + 8)
  }
  // Self-call text and branch boxes use separate groups. Widen only intersecting boxes, headers, and dividers.
  if (calls.length) for (const border of root.querySelectorAll('.fragment-border')) {
    const box = border.getBoundingClientRect()
    let extra = 0
    for (const call of calls) {
      if (call.top < box.top || call.bottom > box.bottom || call.left < box.left || call.left >= box.right) continue
      extra = Math.max(extra, (call.right - box.right) * scale + 8)
    }
    if (!extra) continue
    border.width.baseVal.value += extra
    const group = border.parentElement
    for (const header of group.querySelectorAll(':scope > .fragment-header')) header.width.baseVal.value += extra
    for (const line of group.querySelectorAll(':scope > .fragment-separator')) line.x2.baseVal.value += extra
    right = Math.max(right, (box.right - frame.left) * scale + extra + 8)
  }
  // Keep long titles, notes, and the leftmost number inside the border.
  if (left === 0 && right === view.width) return
  for (const rect of root.querySelectorAll('.frame-border-inner, .frame-border-outer, .frame-header-bg')) {
    rect.x.baseVal.value += left
    rect.width.baseVal.value += right - left - view.width
  }
  const line = root.querySelector('.frame-header-line')
  if (line) {
    line.x1.baseVal.value += left
    line.x2.baseVal.value += right - view.width
  }
  view.x += left
  view.width = right - left
}

// ZenUML embeds its own stylesheet in the SVG. Match the sequence diagram's colors and corners.
export function zenSvg(svg, theme) {
  const { bg, fg, surface, muted, border, line, accent, violet, family } = theme
  const colors = laneColors(theme)
  const mixed = (color, weight, base) => `color-mix(in srgb,${color} ${weight}%,${base})`
  const style = `<style>
    .frame-border-outer {fill:${border};rx:${radius(theme, 16)}px}
    .frame-border-inner, .frame-header-bg {fill:${bg};rx:${radius(theme, 15)}px}
    .participant-box {stroke-width:1.5px;rx:${radius(theme, 11)}px}
    ${colors.map((color, i) => `.participant:nth-of-type(5n + ${i + 1}) .participant-box {${family === 'linework'
      ? `fill:${color};stroke:${color}` : `fill:${surface};stroke:${mixed(color, 70, border)}`}}`).join('\n    ')}
    .occurrence {fill:${mixed(accent, 24, surface)};stroke:${mixed(accent, 60, border)};rx:3px}
    .fragment-header {fill:${mixed(violet, 16, bg)};stroke:none}
    .frame-header-line, .fragment-separator {stroke:${border}}
    .lifeline {stroke:${line};stroke-opacity:.6}
    .fragment-border {stroke:${mixed(violet, 50, border)};rx:${radius(theme, 12)}px}
    g:has(> rect[fill="#fff"] + .fragment-section-label) {opacity:1}
    rect[fill="#fff"]:has(+ .fragment-section-label) {fill:${bg}}
    .participant-label {fill:${family === 'linework' ? bg : fg};font-weight:650}
    .frame-title, .message-label, .return-label, .fragment-condition, .seq-number {fill:${fg}}
    .fragment-section-label {fill:${fg};font-weight:550}
    .comment-text {fill:${muted};opacity:1;stroke:${bg};stroke-width:4px;paint-order:stroke}
    .participant-icon {color:${family === 'linework' ? bg : fg}}
    .message-line, .self-call path[stroke="#000"], .arrow-head, .arrow-head path {stroke:${family ? line : accent}}
    .self-call path[fill="#000"], .arrow-head:not(.arrow-open), .arrow-head path[fill="#000"] {fill:${family ? line : accent}}
    .fragment-label, .fragment svg[fill="#000"] {fill:${violet};font-weight:700}
    .fragment path[stroke="#000"] {stroke:${violet}}
    .return-line, .return-arrow {stroke:${family ? line : violet}}
    .return-icon {fill:${violet}}
  </style>`
  return svg.replace(/<\/svg>$/, () => style + '</svg>')
}
