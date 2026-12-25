import React, { useEffect, useState } from 'react'
import { mermaidConfig } from '../themes/index.mjs'
import { diagram, originalSvg } from '../../scripts/diagram/index.mjs'
import { initialTheme, Theme } from './context.mjs'
import { Canvas, Diagram } from './canvas.jsx'
import { Guide } from './guide.jsx'

// Load the embedded engine once, on demand for guides, comparisons, or SVG theme changes.
async function loadEngine() {
  const packed = document.getElementById('engine')
  if (!packed) return
  const bytes = Uint8Array.from(atob(packed.textContent), c => c.charCodeAt(0))
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  const script = document.createElement('script')
  script.textContent = await new Response(stream).text()
  document.head.append(script)
  script.remove()
  packed.remove()
}

// Mermaid shares configuration and node hooks. Render serially and skip pages the user has left.
let pending = Promise.resolve()
function useDrawing(draw) {
  const [result, setResult] = useState(null)
  useEffect(() => {
    let active = true
    pending = pending.then(async () => {
      if (!active) return
      try {
        await loadEngine()
        if (!active) return
        const value = await draw()
        if (active) setResult({ value })
      } catch (error) {
        if (active) setResult({ error: error.message ?? String(error) })
      }
    })
    return () => { active = false }
  }, [])
  return result
}

// Render guide pages on demand and preserve the initial layout and syntax of user diagrams.
function Draw({ graph }) {
  const theme = React.useContext(Theme)
  const result = useDrawing(async () => {
    const config = mermaidConfig(theme)
    if (graph.diagramType === 'gantt') config.gantt = { ...config.gantt, useWidth: graph.width }
    mermaid.initialize(config)
    const rendered = await diagram({ ...graph, native: !graph.guide, theme })
    if (rendered.skip) throw Error(rendered.skip)
    return { ...rendered, id: graph.id, title: graph.title }
  })
  if (!result?.value) return <p className="render-status" role="status">{result?.error || '…'}</p>
  return <Drawing graph={result.value} />
}

function Drawing({ graph }) {
  return graph.type === 'native' ? <Canvas graph={graph} /> : <Diagram graph={graph} />
}

export function View({ graph, themeId }) {
  const redraw = graph.type === 'native' && themeId !== initialTheme && graph.diagramType !== 'zenuml'
  return graph.guide || redraw ? <Draw graph={graph} /> : <Drawing graph={graph} />
}

export function Comparison({ graph, sections, theme }) {
  const result = useDrawing(() => graph.diagramType === 'zenuml' ? graph.original : originalSvg(graph.source, graph.lang))
  return <Guide graph={graph} sections={sections} theme={theme} original={result ? result.value ?? null : undefined} />
}
