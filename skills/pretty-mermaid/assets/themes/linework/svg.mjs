// Align the grid behind bars and lines with the value-axis ticks.
export function drawGrid({ root, theme, element, db }) {
  const horizontal = db.getChartConfig().chartOrientation === 'horizontal'
  const plot = root.querySelector('.plot')
  const axis = root.querySelector(horizontal ? '.left-axis [class$="-line"] path' : '.bottom-axis .axis-line path')?.getBBox()
  if (!axis || !plot) return
  const labels = root.querySelectorAll(horizontal ? '.top-axis .label text' : '.left-axis .label text')
  for (const label of labels) {
    const { e: x, f: y } = label.transform.baseVal.getItem(0).matrix
    const d = horizontal ? `M${x} ${axis.y} v${axis.height}` : `M${axis.x} ${y} h${axis.width}`
    plot.before(element('path', { d, stroke: theme.line, 'stroke-width': 1, 'stroke-opacity': .65, fill: 'none' }))
  }
}
