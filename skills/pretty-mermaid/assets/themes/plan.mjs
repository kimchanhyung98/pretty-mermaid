import { translate } from '../lang.mjs'
import { cardLabel, escape, radius } from './card.mjs'
import { arrowhead, cardFace, folderEdgeY, number, textOf } from './face.mjs'

function panel({ element, theme }, attributes, kind, tone, size) {
  const box = element('rect', { ...attributes, rx: radius(theme, size), class: 'mf-panel mf-' + kind })
  box.style.setProperty('--tone', tone)
  return box
}

const eventKinds = { Ui: ['화면', 'UI', 'screen'], Processor: ['처리기', 'Processor', 'response'],
  ReadModel: ['읽기 모델', 'Read Model', 'source'], Command: ['명령', 'Command', 'task'], Event: ['이벤트', 'Event', 'event'] }

export function styleEvents(context) {
  const { root, theme, lang, element, blocks } = context
  const t = translate(lang)
  const { themeVariables } = mermaid.mermaidAPI.getConfig()
  const boxes = []
  for (const el of root.querySelectorAll('.em-box')) {
    const box = el.querySelector('rect'), text = el.querySelector('foreignObject span')
    const [x, y, width, height] = number(box, 'x', 'y', 'width', 'height')
    const tone = box.getAttribute('stroke')
    const kind = Object.keys(eventKinds).find(name => themeVariables[`em${name}Stroke`] === tone)
    if (!kind || !text) continue
    const [ko, en, icon] = eventKinds[kind]
    const name = t(ko, en)
    const title = text.innerHTML
    const html = cardLabel({ id: title }, { name, icon, title }, theme)
    const tab = theme.family === 'explorer' ? 21 : 0
    const face = { x, y: y + tab, width, height: height - tab }
    el.replaceChildren(panel(context, face, 'surface', tone),
      ...(tab ? [element('rect', { ...face, width: 4, style: `fill:${tone}` })] : []),
      cardFace(context, { x, y, width, height }, html, tone))
    boxes.push({ x, y, width, height, tone, tab: el.querySelector('.mf-tab') })
    blocks.push([el, tone])
  }
  const at = (x, y) => boxes.find(box => x >= box.x - 1 && x <= box.x + box.width + 1 && y >= box.y - 1 && y <= box.y + box.height + 1)
  for (const line of root.querySelectorAll('.em-relation')) {
    const [x1, y1, x2, y2] = line.getAttribute('d').match(/-?[\d.]+/g).map(Number)
    const target = at(x2, y2)
    if (theme.family === 'explorer') {
      const start = folderEdgeY(at(x1, y1), x1, y1)
      const end = folderEdgeY(target, x2, y2)
      line.setAttribute('d', `M${x1} ${start} L${x2} ${end}`)
    }
    const tone = theme.family ? theme.line : target?.tone ?? theme.line
    line.style.stroke = tone
    line.setAttribute('marker-end', arrowhead(context, tone))
  }
}

export function styleTimeline(context) {
  const { root, theme, element, colors, blocks } = context
  for (const node of root.querySelectorAll('.timeline-node')) {
    const section = /section-(-?\d+)/.exec(node.getAttribute('class'))
    const line = node.querySelector('line'), text = node.querySelector('text')
    if (!section || !line || !text) continue
    const tone = colors[(Number(section[1]) + 1) % colors.length]
    const [width, height] = number(line, 'x2', 'y1')
    const event = node.parentNode.classList.contains('eventWrapper')
    const box = { x: 0, y: 0, width, height }
    const side = theme.family === 'explorer' && event
    node.replaceChildren(panel(context, box, event ? 'surface' : 'head', tone, event ? 11 : 14),
      ...(side ? [element('rect', { width: 4, height, style: `fill:${tone}` })] : []),
      cardFace(context, box, event ? `<span class="mf-entry">${textOf(text)}</span>`
        : `<span class="mf-shape mf-head"><span class="mf-title">${textOf(text)}</span></span>`, tone))
    node.parentNode.style.setProperty('--tone', tone)
    blocks.push([node, tone])
  }
  const lines = [...root.querySelectorAll('.lineWrapper')]
  for (const line of lines) {
    const task = line.previousElementSibling
    const tone = task?.classList.contains('taskWrapper') ? task.style.getPropertyValue('--tone') : theme.line
    const path = line.querySelector('line')
    path.style.stroke = tone
    path.style.strokeOpacity = tone === theme.line ? 1 : .6
    path.setAttribute('marker-end', arrowhead(context, tone))
  }
}

export function styleJourney(context) {
  const { root, theme, colors, blocks } = context
  root.querySelector('text[font-size="4ex"]')?.classList.add('mf-heading')
  for (const box of root.querySelectorAll('rect.journey-section, rect.task')) {
    const tone = colors[Number(/type-(\d+)/.exec(box.getAttribute('class'))?.[1] ?? 0) % colors.length]
    const head = box.classList.contains('journey-section')
    const [x, y, width, height] = number(box, 'x', 'y', 'width', 'height')
    box.setAttribute('class', 'mf-panel mf-' + (head ? 'band' : 'surface'))
    box.setAttribute('rx', radius(theme, 12))
    box.setAttribute('ry', radius(theme, 12))
    box.style.setProperty('--tone', tone)
    box.parentNode.style.setProperty('--tone', tone)
    const label = box.parentNode.querySelector('switch')
    const text = label.querySelector('.label')?.textContent ?? label.textContent
    label.replaceWith(cardFace(context, { x, y, width, height }, `<span class="mf-entry ${head ? 'mf-band-name' : 'mf-center'}">${escape(text.trim())}</span>`, tone))
    if (!head) blocks.push([box, tone])
  }
  // Face height encodes satisfaction, with 120 units between scores of 5 and 1.
  for (const face of root.querySelectorAll('.face')) {
    const score = 5 - (Number(face.getAttribute('cy')) - 300) / 30
    const tone = score >= 4 ? theme.result : score >= 3 ? theme.warning : theme.error
    face.parentNode.style.setProperty('--mood', tone)
  }
}

export function stylePacket({ root, colors, blocks }) {
  const labels = root.querySelectorAll('.packetLabel')
  root.querySelectorAll('.packetBlock').forEach((box, i) => {
    const tone = colors[i % colors.length]
    box.style.setProperty('--tone', tone)
    blocks.push([box, tone])
    // Shrink labels in narrow cells such as single bits to avoid crossing cell boundaries.
    const space = box.width.baseVal.value - 4, width = labels[i].getComputedTextLength()
    if (width > space) labels[i].style.fontSize = 15 * space / width + 'px'
  })
}
