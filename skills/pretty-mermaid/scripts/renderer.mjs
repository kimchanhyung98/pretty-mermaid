import { writeFileSync } from 'node:fs'
import { availableParallelism, totalmem } from 'node:os'
import { join } from 'node:path'
import { translate } from '../assets/lang.mjs'
import { themes, gridFor, zenSvg } from '../assets/themes/index.mjs'
import { iconCredit, loadDiagram, viewer } from './bundle.mjs'
import { captureAll } from './capture.mjs'

async function parse(page, { source, id, file, title, group, label, lang }, options) {
  try {
    const graph = await page.evaluate(input => mermaidFlow.diagram(input), { source, id, lang, ...options })
    if (graph.warning) console.warn('[' + id + '] ' + graph.warning)
    return { ...graph, title: title || graph.title || id, group, label, source, id, lang }
  } catch (error) {
    throw Error(file + ' [' + id + '] ' + error.message.split('\n    at ')[0])
  }
}

export async function render(page, items, outputs, stage, { values, resolved }, deps) {
  const theme = themes[resolved.theme]
  const grid = gridFor(theme, resolved.grid)
  const html = outputs.has('index.html')
  const needed = items.filter(({ id }) => html || outputs.has(id + '.png') || outputs.has(id + '.svg'))
  const extensions = await loadDiagram(page, needed, stage, theme, deps, html)
  const graphs = [], captures = []
  const skipped = new Set()
  for (const item of needed) {
    const graph = await parse(page, item, { native: values.native, theme, grid })
    if (graph.skip) {
      console.error(item.file + ' [' + item.id + '] ' + translate(item.lang)('이 그림을 제외합니다. ', 'Skipping diagram. ') + graph.skip)
      skipped.add(item)
      continue
    }
    graphs.push(graph)
    const { id, type, nodes } = graph
    if (type === 'native' && outputs.has(id + '.svg')) {
      const { svg, zen } = nodes[0].data
      const credit = extensions.icons.length && svg.includes('label-icon') ? '<!-- ' + iconCredit + ' -->\n' : ''
      writeFileSync(join(stage, id + '.svg'), credit + (zen ? zenSvg(svg, theme) : svg))
    }
    if (outputs.has(id + '.png') || (type !== 'native' && outputs.has(id + '.svg'))) captures.push(graph)
  }
  if (graphs.length && (html || captures.length)) {
    // Prerender only the original ZenUML comparison because the browser bundle omits the plugin.
    if (html) for (const graph of graphs) {
      if (graph.diagramType !== 'zenuml') continue
      graph.original = await page.evaluate(([source, lang]) => mermaidFlow.originalSvg(source, lang), [graph.source, graph.lang])
    }
    const build = await viewer(graphs, extensions, resolved, deps)
    if (captures.length) {
      const jobs = Number(values.jobs ?? (availableParallelism() <= 2 || totalmem() < 8 * 1024 ** 3 ? 1 : 2))
      await captureAll(page, captures, stage, outputs, { jobs, html: build(true) })
    }
    if (html) writeFileSync(join(stage, 'index.html'), build(false))
  }
  return items.filter(item => !skipped.has(item))
}
