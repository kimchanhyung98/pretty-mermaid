export function mix(a, b, weight) {
  return '#' + [1, 3, 5].map(i => {
    const channel = c => parseInt(c.slice(i, i + 2), 16)
    return Math.round(channel(a) * weight + channel(b) * (1 - weight)).toString(16).padStart(2, '0')
  }).join('')
}

export function packetColors({ mode, muted, fg, accent, surface }) {
  return {
    startByteColor: muted, endByteColor: muted, labelColor: fg, titleColor: fg,
    blockFillColor: mix(accent, surface, mode === 'dark' ? .34 : .17), blockStrokeColor: accent,
  }
}

// C4 shapes share the flowchart background and use icons and border colors to distinguish types.
export function c4Colors({ surface, border }) {
  const colors = {}
  for (const kind of ['person', 'system', 'system_db', 'system_queue', 'container', 'container_db', 'container_queue', 'component', 'component_db', 'component_queue']) {
    for (const prefix of ['', 'external_']) {
      colors[prefix + kind + '_bg_color'] = surface
      colors[prefix + kind + '_border_color'] = border
    }
  }
  return colors
}

export function eventColors({ surface, border, mode, muted, violet, result, accent, warning }) {
  const colors = { emSwimlaneBackgroundOdd: surface, emSwimlaneBackgroundStroke: border }
  for (const [kind, ink] of Object.entries({ Ui: muted, Processor: violet, ReadModel: result, Command: accent, Event: warning })) {
    colors['em' + kind + 'Fill'] = mix(ink, surface, mode === 'dark' ? .19 : .1)
    colors['em' + kind + 'Stroke'] = ink
  }
  return colors
}
