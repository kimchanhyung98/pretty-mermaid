import { escape } from './card.mjs'
import { iconSvg } from './icons.mjs'

const ctx = document.createElement('canvas').getContext('2d')
export function textWidth(text, font) {
  ctx.font = font + ' system-ui, -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif'
  return ctx.measureText(text).width
}

export const number = (el, ...names) => names.map(name => Number(el.getAttribute(name)))

// Extend lines to the card body only where they meet the empty space beside the tab.
export function folderEdgeY(box, x, y) {
  if (!box?.tab || Math.abs(y - box.y) > .5 || x <= box.x + box.tab.offsetWidth) return y
  return box.y + box.tab.offsetHeight
}

// Place card text inside the SVG shape using its coordinate system.
export function cardFace({ element }, { x, y, width, height }, html, tone) {
  const face = element('foreignObject', { x, y, width, height, class: 'mf-fill' })
  face.innerHTML = `<div xmlns="http://www.w3.org/1999/xhtml">${html}</div>`
  face.style.setProperty('--tone', tone)
  for (const mark of face.querySelectorAll('i[data-icon]')) mark.append(iconSvg(mark.dataset.icon, element))
  return face
}

// Text wider than Mermaid's allocated space can clip or overlap adjacent shapes.
// Expand edge labels and shrink text inside fixed outlines until it fits.
export function fitText(root) {
  for (const box of root.querySelectorAll('foreignObject')) {
    const text = box.firstElementChild, content = text?.firstElementChild
    const width = box.width.baseVal.value, extra = text ? text.scrollWidth - width : 0
    if (box.matches('.mf-fill')) {
      for (let scale = .95; scale > .6 && (content.offsetHeight > text.clientHeight + 1 || text.scrollWidth > text.clientWidth + 1); scale -= .05) {
        text.style.cssText = `transform:scale(${scale});transform-origin:0 0;width:${100 / scale}%;height:${100 / scale}%`
      }
    } else if (extra > 1 && box.closest('.edgeLabel')) {
      box.setAttribute('x', Number(box.getAttribute('x')) - extra / 2)
      box.setAttribute('width', width + extra)
    } else if (extra > 1 && box.closest('.node')) {
      text.style.transform = `scale(${width / text.scrollWidth})`
      text.style.transformOrigin = '0 50%'
    }
  }
}

// Arrowheads cannot inherit the line color, so create one per color.
export function arrowhead({ root, element }, color, open = false) {
  const id = root.id + (open ? '-open-' : '-arrow-') + color.slice(1)
  if (!root.querySelector('#' + id)) {
    const marker = element('marker', { id, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 9, markerHeight: 9,
      markerUnits: 'userSpaceOnUse', orient: 'auto-start-reverse' })
    marker.append(element('path', open ? { d: 'M2 1L9 5L2 9', style: `fill:none;stroke:${color};stroke-width:1.8` }
      : { d: 'M0 0L10 5L0 10z', style: `fill:${color};stroke:none` }))
    root.prepend(marker)
  }
  return `url(#${id})`
}

// Mermaid replaces codes such as `#quot;` with placeholders until it returns the SVG.
export const plain = text => escape(text ?? '').replace(/ﬂ°°(\d+)¶ß/g, '&#$1;').replace(/ﬂ°(\w+)¶ß/g, '&$1;')
  .replace(/&lt;br\s*\/?&gt;/gi, '<br>')

// Join SVG text split across multiple lines into a single label.
export const textOf = el => escape([...el.querySelectorAll(':scope > tspan')].map(line => line.textContent.trim()).join(' ') ||
  el.textContent.trim())
