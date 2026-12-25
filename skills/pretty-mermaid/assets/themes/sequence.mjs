import { cardLabel, radius, shapeLabel, splitLabel } from './card.mjs'
import { role } from './roles.mjs'
import { arrowhead, cardFace, number, plain, textWidth } from './face.mjs'

const frameTones = { loop: 'violet', alt: 'warning', opt: 'accent', par: 'result', critical: 'error', break: 'error' }

// Mermaid measures participants as one line. Reserve extra height only for cards with a header and body.
export function spaceSequence(source, db, theme) {
  const size = mermaid.mermaidAPI.getConfig().sequence
  const explorer = theme.family === 'explorer'
  let height = size.height, width = size.width
  for (const actor of db.getActors().values()) {
    if (!['participant', 'actor'].includes(actor.type)) continue
    const { name, title, note } = splitLabel(plain(actor.description))
    if (!name && !note) continue
    const rows = [name, title, note].filter(Boolean).flatMap(text => text.split('<br>')).length
    height = Math.max(height, explorer ? 18 + rows * 20 : 38 + rows * 26)
    width = Math.max(width, explorer ? 148 : 204)
  }
  if (height === size.height && width === size.width) return source
  const init = JSON.stringify({ sequence: { height, width } })
  return source.replace(/^(?:---\r?\n[\s\S]*?\r?\n---\r?\n)?/, prefix => prefix + '%%{init: ' + init + '}%%\n')
}

export function styleSequence(context) {
  const { root, theme, element, colors, db, blocks } = context
  const { family, line: neutral } = theme
  const lifelines = [...root.querySelectorAll('.actor-line')].sort((a, b) => a.x1.baseVal.value - b.x1.baseVal.value)
  const tones = new Map()
  const actors = db.getActors(), size = mermaid.mermaidAPI.getConfig().sequence

  for (const [lane, line] of lifelines.entries()) {
    const name = line.getAttribute('name'), actor = actors.get(name)
    const label = splitLabel(plain(actor?.description), plain(name))
    const { kind, color } = role({ role: label.name || actor?.type, lane }, theme)
    const tone = label.name ? color : colors[lane % colors.length]
    tones.set(name, tone)
    line.style.setProperty('--tone', tone)
    // Keep distinct participant symbols such as databases and queues.
    if (!['participant', 'actor'].includes(actor?.type)) {
      for (const el of root.querySelectorAll(`[data-id="${CSS.escape(name)}"], [name="${CSS.escape(name)}"]`)) el.style.setProperty('--tone', tone)
      continue
    }
    const person = actor.type === 'actor'
    const html = cardLabel({ id: name }, { ...label, icon: kind }, theme)
    for (const el of root.querySelectorAll(person ? 'g.actor-man' : 'rect.actor')) {
      if (el.getAttribute('name') !== name) continue
      const torso = el.querySelector('[id^="actor-man-torso"]')
      // Mermaid reserves space for a person symbol based on the label width.
      const width = Number(el.querySelector('circle')?.getAttribute('width')) || size.width, height = size.height
      // The person's torso is 25 units below the top of the participant box.
      const box = person ? { x: Number(line.getAttribute('x1')) - width / 2, y: Number(torso.getAttribute('y1')) - 25, width, height }
        : Object.fromEntries(['x', 'y', 'width', 'height'].map(key => [key, Number(el.getAttribute(key))]))
      // Repeat only the name at the lifeline end, keeping the card width for long or multiline names.
      const title = label.title || label.note || label.name
      const endpoint = el.classList.contains('actor-bottom') && !db.getDestroyedActors().has(name) &&
        family !== 'explorer' && !title.includes('<br>')
      const tagWidth = endpoint && Math.ceil(textWidth(title, '600 14px')) + 56
      const compact = endpoint && tagWidth <= box.width
      if (compact) {
        box.x += (box.width - tagWidth) / 2
        box.width = tagWidth
        box.height = 36
      }
      const card = element('rect', { ...box, rx: radius(theme, compact ? 12 : 14), class: 'mf-actor' })
      card.style.setProperty('--tone', tone)
      const face = cardFace(context, box, compact ? shapeLabel({ title, icon: kind }, theme) : html, tone)
      if (compact) face.classList.add('mf-endpoint')
      const parts = [card, face]
      const top = el.classList.contains('actor-top')
      if (person) {
        el.replaceChildren(...parts)
        el.removeAttribute('class')
      } else {
        for (const line of el.parentNode.querySelectorAll('text.actor')) line.remove()
        el.replaceWith(...parts)
      }
      if (family === 'explorer') {
        const tab = face.querySelector('.mf-tab')?.offsetHeight ?? 0
        card.setAttribute('y', box.y + tab)
        card.setAttribute('height', box.height - tab)
        face.before(element('rect', { x: box.x, y: box.y + tab, height: box.height - tab, width: 4, style: `fill:${tone};stroke:none` }))
      }
      if (top) {
        blocks.push([card, tone, line])
        if (person) line.setAttribute('y1', box.y + height)
      } else if (person) {
        // For diagrams with only person symbols, Mermaid reserves just 65 units at the bottom.
        const view = root.viewBox.baseVal
        view.height = Math.max(view.height, box.y + height + size.diagramMarginY - view.y)
      }
    }
  }

  // Without bottom participants, Mermaid extends lifelines to 2000. Limit the minimap to the visible length.
  const bottom = root.viewBox.baseVal.y + root.viewBox.baseVal.height
  for (const line of lifelines) {
    if (line.y2.baseVal.value > bottom) line.setAttribute('y2', bottom)
  }
  if (root.querySelector('.mf-endpoint')) {
    const bounds = root.getBBox()
    root.viewBox.baseVal.height = bounds.y + bounds.height + size.diagramMarginY - root.viewBox.baseVal.y
  }
  for (const message of root.querySelectorAll('[data-et="message"]')) {
    const tone = family ? neutral : tones.get(message.getAttribute('data-to')) ?? theme.accent
    message.style.stroke = tone
    message.style.setProperty('--tone', tone)
    for (const end of ['marker-start', 'marker-end']) {
      const [, kind] = /-(arrowhead|filled-head)\)/.exec(message.getAttribute(end)) ?? []
      // Use an open arrowhead for a message that does not wait for a response.
      if (kind) message.setAttribute(end, arrowhead(context, tone, kind === 'filled-head'))
    }
  }
  numberChips(context)
  for (const frame of root.querySelectorAll('[data-et="control-structure"]')) styleFrame(context, frame)
}

// Mermaid scales the number circle with the line width but fixes the font size.
// Use a badge that fits the digits and matches the message color.
function numberChips({ root, theme, element, db }) {
  for (const label of root.querySelectorAll('text.sequenceNumber')) {
    const marker = label.previousElementSibling
    if (!marker?.matches('line[marker-start$="-sequencenumber)"]')) continue
    const message = marker.previousElementSibling
    const tone = message?.style.getPropertyValue('--tone') || theme.accent
    let [x, y] = number(marker, 'x1', 'y1')
    const width = Math.max(22, Math.ceil(textWidth(label.textContent, '700 12px')) + 12)
    // A participant destroyed on its final send needs the number centered on its card.
    if (message?.matches('line') && db.getDestroyedActors().has(message.getAttribute('data-from'))) {
      const [start, end] = number(message, 'x1', 'x2')
      if (Math.abs(start - x) > width / 2) x = start + Math.sign(end - start) * (width / 2 + 8)
    }
    // Self-call labels share the number's axis, so leave space just above the number.
    if (message?.matches('path') && message.previousElementSibling?.matches('.messageText')) {
      message.previousElementSibling.setAttribute('transform', 'translate(0,-6)')
    }
    const chip = element('rect', { x: x - width / 2, y: y - 9, width, height: 18, rx: radius(theme, 7), class: 'mf-number' })
    chip.style.setProperty('--tone', tone)
    label.style.setProperty('--tone', tone)
    label.setAttribute('x', x)
    label.setAttribute('y', y)
    marker.replaceWith(chip)
  }
}

// Replace four dashed edges with one shaded region and keep only the condition dividers.
function styleFrame({ theme, element }, frame) {
  const lines = [...frame.querySelectorAll('.loopLine')], tab = frame.querySelector('.labelBox'), name = frame.querySelector('.labelText')
  if (lines.length < 4 || !tab || !name) return
  const tone = theme[frameTones[name.textContent.trim()] ?? 'accent']
  const [x, y, right] = number(lines[0], 'x1', 'y1', 'x2'), [bottom] = number(lines[1], 'y2')
  frame.style.setProperty('--tone', tone)
  for (const line of lines.slice(0, 4)) line.remove()
  frame.prepend(element('rect', { x, y, width: right - x, height: bottom - y, rx: radius(theme), class: 'mf-frame' }))
  const width = textWidth(name.textContent, '700 12px') + 18
  tab.replaceWith(element('rect', { x: x + 8, y: y + 6, width, height: 21, rx: radius(theme, 7), class: 'mf-frame-tab' }))
  name.setAttribute('x', x + 8 + width / 2)
  name.setAttribute('y', y + 17)
  // Start the condition just after the name to avoid message labels.
  const text = frame.querySelector('.loopText')
  if (text && !text.nextElementSibling?.matches('.loopText')) place(text, x + width + 18, y + 17)
  frame.querySelectorAll('.sectionTitle').forEach((title, i) => {
    const line = lines[4 + i]
    if (line) place(title, x + 14, Number(line.getAttribute('y1')) + 17)
  })
}

function place(text, x, y) {
  text.style.textAnchor = 'start'
  for (const el of [text, ...text.querySelectorAll('tspan')]) el.setAttribute('x', x)
  if (text.querySelectorAll('tspan').length < 2) text.setAttribute('y', y)
}
