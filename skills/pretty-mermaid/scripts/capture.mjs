import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { translate } from '../assets/lang.mjs'
import { contextOptions } from './runtime.mjs'

// Preserve HTML labels, icons, and vector edges in static SVGs for browsers.
function snapshotSvg(title) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('width', innerWidth)
  svg.setAttribute('height', innerHeight)
  svg.setAttribute('viewBox', '0 0 ' + innerWidth + ' ' + innerHeight)
  const name = document.createElementNS(svg.namespaceURI, 'title')
  name.textContent = title
  const frame = document.createElementNS(svg.namespaceURI, 'foreignObject')
  frame.setAttribute('width', '100%')
  frame.setAttribute('height', '100%')
  const body = document.createElement('body')
  body.style.cssText = document.documentElement.style.cssText
  const canvas = document.querySelector('.canvas').cloneNode(true)
  canvas.querySelectorAll('a').forEach(link => link.removeAttribute('href'))
  body.append(document.querySelector('style').cloneNode(true), canvas)
  frame.append(body)
  svg.append(name, frame)
  return new XMLSerializer().serializeToString(svg)
}

async function capture(page, graph, stage, outputs) {
  const { id, nodes, edges } = graph
  // Navigate within one viewer so each tab loads React and the diagram data only once.
  await page.evaluate(id => { location.hash = encodeURIComponent(id) }, id)
  const frame = await page.locator('.canvas[data-id="' + id + '"]').evaluate(el => ({
    width: el.offsetWidth, height: el.offsetHeight,
  }))
  await page.setViewportSize(frame)
  await page.waitForFunction(([n, e]) => {
    return document.querySelectorAll('.react-flow__node').length === n &&
      document.querySelectorAll('.react-flow__edge-path').length === e
  }, [nodes.length, edges.length], { timeout: 8000 })
  await page.evaluate(async message => {
    await document.fonts.ready
    await Promise.all([...document.images].map(img => img.decode()))
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const cards = [...document.querySelectorAll('.card')]
    const boxes = cards.map(n => n.getBoundingClientRect())
    boxes.forEach((a, i) => {
      const clipped = a.top < 0 || a.bottom > innerHeight || a.right > innerWidth || a.left < 0 ||
        cards[i].scrollWidth > cards[i].clientWidth || cards[i].scrollHeight > cards[i].clientHeight
      const overlap = boxes.some((b, j) => j < i && a.left < b.right && a.right > b.left &&
        a.top < b.bottom && a.bottom > b.top)
      if (clipped || overlap) throw Error(message + cards[i].innerText)
    })
  }, translate(graph.lang)('카드가 잘리거나 겹칩니다. ', 'Clipped or overlapping card: '))
  if (graph.type !== 'native' && outputs.has(id + '.svg')) {
    writeFileSync(join(stage, id + '.svg'), await page.evaluate(snapshotSvg, graph.title))
  }
  if (outputs.has(id + '.png')) await page.screenshot({ path: join(stage, id + '.png') })
}

export async function captureAll(page, graphs, stage, outputs, { jobs, html }) {
  // Use a separate path for a capture page that may contain only a subset of the diagrams.
  const file = join(stage, 'capture.html')
  writeFileSync(file, html)
  const url = pathToFileURL(file).href
  let next = 0
  async function worker(tab) {
    await tab.goto(url)
    while (next < graphs.length) {
      const graph = graphs[next++]
      try {
        await capture(tab, graph, stage, outputs)
      } catch (error) {
        next = graphs.length
        throw Error('[' + graph.id + '] ' + error.message)
      }
    }
  }
  // Isolate browser contexts per tab to avoid repeated tiles in large SVG captures.
  const browser = page.context().browser()
  const workers = Array.from({ length: Math.min(jobs, graphs.length) }, async (_, i) =>
    worker(i ? await (await browser.newContext(contextOptions)).newPage() : page))
  const results = await Promise.allSettled(workers)
  for (const result of results) if (result.status === 'rejected') throw result.reason
}
