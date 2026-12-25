import { number, textWidth } from './face.mjs'

// Invert only default values inside bars and respect Mermaid's colors when preserving source styling.
export function colorXYLabels({ root, theme }) {
  const { xyChart, themeVariables } = mermaid.mermaidAPI.getConfig()
  const palette = mermaid.mermaidAPI.getSiteConfig().themeVariables.xyChart.plotColorPalette
  if (themeVariables.xyChart.plotColorPalette !== palette) return
  for (const label of root.querySelectorAll(`.plot [class^="bar-plot-"] text[fill="${theme.fg}"]`)) {
    const outside = label.dataset.position ? label.dataset.position === 'outside' : xyChart.showDataLabelOutsideBar
    if (!outside) label.setAttribute('fill', theme.bg)
  }
}

// Bars and lines share a value axis. Interpolate between ticks to find the range endpoints.
function valueScale(root, bars, horizontal, min) {
  const ticks = root.querySelectorAll(horizontal ? '.top-axis .label text' : '.left-axis .label text')
  const interpolate = ([a, p], [b, q]) => value => p + (value - a) * (q - p) / (b - a)
  if (ticks.length > 1) {
    const point = tick => [Number(tick.textContent), tick.transform.baseVal.getItem(0).matrix[horizontal ? 'e' : 'f']]
    return interpolate(point(ticks[0]), point(ticks[ticks.length - 1]))
  }
  // Hidden tick labels remove the axis margin, so the original bar baseline marks the minimum.
  const bar = bars.find(item => item.value !== min)
  if (bar) return interpolate([min, bar.bottom], [bar.value, bar.tip])
}

export function styleXYChart({ root, db, element }) {
  const { chartOrientation, showDataLabel, showDataLabelOutsideBar } = db.getChartConfig()
  const { yAxis: { min, max }, plots } = db.getXYChartData()
  if (!plots.some(plot => plot.type === 'bar') || min === max) return
  const horizontal = chartOrientation === 'horizontal'
  const [axis, length, cross, thickness] = horizontal ? ['x', 'width', 'y', 'height'] : ['y', 'height', 'x', 'width']
  const bars = []
  for (const [index, plot] of plots.entries()) {
    if (plot.type !== 'bar') continue
    const group = root.querySelector('.plot .bar-plot-' + index)
    group.querySelectorAll('rect').forEach((bar, i) => {
      const [start, size] = number(bar, axis, length)
      const tip = horizontal ? start + size : start
      const bottom = horizontal ? start : start + size
      bars.push({ bar, tip, bottom, value: plot.data[i][1] })
    })
  }
  const position = valueScale(root, bars, horizontal, min)
  if (!position) return
  // If zero falls outside the range, use the nearest boundary as the baseline.
  const base = Math.max(min, Math.min(0, max))
  // Extend into Mermaid's end padding so bars at the boundary remain visible.
  const inset = bars[0].bottom - position(min)
  const origin = position(base) + (min > 0 ? inset : max < 0 ? -inset : 0)
  // Mermaid reuses the first series' values for other series and skips labels on zero-length bars.
  if (showDataLabel) root.querySelectorAll('.plot [class^="bar-plot-"] text').forEach(label => label.remove())
  for (const { bar, tip, value } of bars) {
    const extent = value === 0 ? 0 : Math.abs(tip - origin)
    bar.setAttribute(axis, Math.min(tip, origin))
    bar.setAttribute(length, extent)
    const [start, width] = number(bar, cross, thickness)
    if (!showDataLabel) {
      // Keep bar centers and line coordinates fixed while separating the outer bars from the axes.
      const gap = Math.min(4, width * .1)
      bar.setAttribute(cross, start + gap)
      bar.setAttribute(thickness, width - gap * 2)
      continue
    }
    const text = textWidth(String(value), '13px')
    const scale = Math.min(1, width / (horizontal ? 16 : text + 4))
    const need = (horizontal ? text : 14) * scale
    const end = position(value < base || base === max ? min : max)
    const direction = Math.sign(end - origin)
    const outside = extent < need + 10 || (showDataLabelOutsideBar && Math.abs(end - tip) >= need + 10)
    const label = element('text', {
      [axis]: tip + (outside ? 1 : -1) * direction * (need / 2 + 5), [cross]: start + width / 2,
      'data-position': outside ? 'outside' : 'inside', 'text-anchor': 'middle', 'dominant-baseline': 'central',
      'font-size': 13 * scale, fill: db.getChartThemeConfig().dataLabelColor,
    })
    label.textContent = value
    bar.parentNode.append(label)
  }
}
