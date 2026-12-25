import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Background, BackgroundVariant, Controls, MiniMap, ReactFlow, useNodesState } from '@xyflow/react'
import { zenSvg } from '../themes/index.mjs'
import { role } from '../themes/roles.mjs'
import { Comparing, Grid, Lang, Theme, familyClass, snapshot } from './context.mjs'
import { Card } from './cards.jsx'
import { connect, flowchartLayout, FlowchartLabels } from './flowchart.jsx'
import { Lane, Message, SequenceBands, SequenceLabels, sequenceLayout } from './sequence.jsx'

function imageSource(data, theme) {
  const svg = (data.zen ? zenSvg(data.svg, theme) : data.svg)
    .replace(/<svg[^>]*>/, tag => tag.replace(/background-[^;"]*;?\s*/g, ''))
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}

const NativeSource = React.createContext(null)

// A Mermaid SVG is a single node. Use the positions and colors of its inner cards for the minimap.
// For charts without individual cards, show a scaled preview.
function Preview({ x, y, width, height }) {
  const { src, blocks } = React.useContext(NativeSource)
  if (!blocks) return <image x={x} y={y} width={width} height={height} href={src} />
  return blocks.map(([left, top, w, h, color], i) =>
    <rect key={i} x={x + left} y={y + top} width={w} height={h} rx={5} fill={color} />)
}

function Native({ data }) {
  return <img alt={data.title} draggable={false} src={React.useContext(NativeSource).src} />
}
const nodeTypes = { card: Card, lane: Lane, native: Native }
const edgeTypes = { message: Message }

// Measure wrapping at the actual font and card width before using the resulting height for layout.
export function Diagram({ graph }) {
  const theme = React.useContext(Theme)
  const explorer = theme.family === 'explorer'
  const measure = useRef(null)
  const [layout, setLayout] = useState(null)
  useLayoutEffect(() => {
    const elements = measure.current.children
    setLayout(graph.type === 'sequence'
      ? sequenceLayout(graph, elements, explorer)
      : flowchartLayout(graph, elements, theme))
  }, [graph, explorer])
  if (layout) return <Canvas graph={layout} />
  return <div ref={measure} className={familyClass(graph.type === 'sequence' ? 'measure lane' : 'measure', theme)} aria-hidden="true">
    {graph.nodes.map(n => <Card key={n.id} id={n.id} data={n.data} measuring />)}
    {graph.type === 'flowchart' && <FlowchartLabels graph={graph} theme={theme} />}
    {graph.type === 'sequence' && <SequenceLabels graph={graph} />}
  </div>
}

const aria = {
  ko: {
    'controls.ariaLabel': '화면 제어', 'controls.zoomIn.ariaLabel': '확대',
    'controls.zoomOut.ariaLabel': '축소', 'controls.fitView.ariaLabel': '전체 보기',
    'minimap.ariaLabel': '미니맵',
  },
  en: {
    'controls.ariaLabel': 'View controls', 'controls.zoomIn.ariaLabel': 'Zoom in',
    'controls.zoomOut.ariaLabel': 'Zoom out', 'controls.fitView.ariaLabel': 'Fit view',
    'minimap.ariaLabel': 'Minimap',
  },
}

// Open at a readable scale and let the fit control show even long diagrams in full.
function viewport(graph, width, height, comparing) {
  const inset = width < 650 ? 16 : 28
  const maxZoom = comparing ? 1 : 1.1
  const fitWidth = (width - 2 * inset) / graph.width
  // Wide side margins already leave room for the minimap and zoom controls.
  const mapWidth = width < 650 ? 114 : 174
  const room = width - graph.width * Math.min(maxZoom, (height - 2 * inset) / graph.height)
  const bottom = comparing ? (width < 650 ? 56 : inset)
    : room >= (mapWidth + 32) * 2 ? inset : width < 650 ? 126 : 144
  const zoom = Math.max(.92, Math.min(maxZoom, fitWidth, (height - inset - bottom) / graph.height))
  const dx = width - graph.width * zoom
  const dy = height - bottom - inset - graph.height * zoom
  const first = graph.nodes[0]
  const start = graph.type === 'flowchart' ? first.position.x + first.width / 2 : 0
  const x = dx >= inset * 2 ? dx / 2 : Math.max(dx - inset, Math.min(inset, width / 2 - start * zoom))
  const y = inset + (dy >= 0 ? dy / 2 : graph.direction === 'BT' ? dy : 0)
  return { x, y, zoom }
}

export function Canvas({ graph }) {
  const theme = React.useContext(Theme)
  const grid = React.useContext(Grid)
  const lang = React.useContext(Lang)
  const comparing = React.useContext(Comparing)
  const native = graph.type === 'native'
  const [nodes, , onNodesChange] = useNodesState(graph.nodes)
  const source = useMemo(() => native ? { src: imageSource(graph.nodes[0].data, theme), blocks: graph.nodes[0].data.blocks } : null, [native, graph, theme])
  const [mobile, setMobile] = useState(innerWidth < 650)
  const flow = useRef(null)
  const canvas = useRef(null)
  const previousSize = useRef(null)
  useEffect(() => {
    if (snapshot) return
    let frame
    // Compare with the previous canvas size even when toggling comparison mode.
    previousSize.current ??= [canvas.current.clientWidth, canvas.current.clientHeight]
    const observer = new ResizeObserver(([{ target }]) => {
      const { clientWidth: width, clientHeight: height } = target
      if (width === previousSize.current[0] && height === previousSize.current[1]) return
      previousSize.current = [width, height]
      const narrow = innerWidth < 650
      setMobile(narrow)
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => flow.current?.setViewport(viewport(graph, width, height, comparing)))
    })
    observer.observe(canvas.current)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [comparing])
  const sequence = graph.type === 'sequence'
  const edges = graph.edges.map(e => sequence ? { ...e, style: {} } : connect(e, graph.nodes, theme))
  const [focus, setFocus] = useState(null)
  useEffect(() => {
    const clear = event => { if (event.key === 'Escape') setFocus(null) }
    addEventListener('keydown', clear)
    return () => removeEventListener('keydown', clear)
  }, [])
  const near = new Set([focus])
  for (const e of edges) {
    if (e.source === focus || e.target === focus || (sequence && e.id === focus)) {
      near.add(e.source)
      near.add(e.target)
    } else if (focus) e.style.opacity = .17
  }
  const visible = nodes.map(n => ({ ...n, className: focus && !near.has(n.id) ? 'dim' : '' }))
  const width = canvas.current?.clientWidth ?? innerWidth
  const fit = {
    padding: { x: '16px', top: '16px', bottom: comparing ? (width < 650 ? '56px' : '16px') : mobile ? '126px' : '144px' },
    // React Flow excludes edge labels beyond node bounds when calculating zoom.
    maxZoom: Math.min(1.1, Math.max(1, width - 32) / graph.width),
  }
  // Keep the minimum zoom for small diagrams and allow larger ones to shrink to 100px on their longest side.
  const minZoom = Math.min(0.09, 100 / Math.max(graph.width, graph.height))
  const frame = snapshot ? { width: Math.ceil(graph.width) + 76, height: Math.ceil(graph.height) + 64 } : undefined
  const initial = snapshot ? { x: 38, y: 32, zoom: 1 } : viewport(graph, width, innerHeight - 60, comparing)
  return <section ref={canvas} className={familyClass('canvas', theme)} data-id={graph.id} style={frame} aria-label={graph.title} aria-description={graph.description}>
    <NativeSource.Provider value={source}>
      <ReactFlow nodes={visible} onNodesChange={onNodesChange} edges={edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes} colorMode={theme.mode}
        onEdgeClick={sequence ? (_, edge) => setFocus(focus === edge.id ? null : edge.id) : undefined}
        elevateNodesOnSelect={!sequence} nodesDraggable={graph.type === 'flowchart'}
        onNodeClick={(_, node) => setFocus(focus === node.id ? null : node.id)}
        onPaneClick={() => setFocus(null)} onKeyDown={event => {
          if (event.key === 'Enter') {
            const id = event.target.closest('.react-flow__node, .react-flow__edge')?.dataset.id
            if (id) setFocus(focus === id ? null : id)
          }
        }}
        minZoom={minZoom} maxZoom={2.5}
        onInit={instance => {
          // Rapid navigation can unmount the previous canvas before its initialization callback runs.
          if (snapshot || !canvas.current) return
          flow.current = instance
          instance.setViewport(viewport(graph, canvas.current.clientWidth, canvas.current.clientHeight, comparing))
        }} defaultViewport={initial} deleteKeyCode={null} nodesConnectable={false}
        edgesFocusable={sequence} ariaLabelConfig={aria[lang]} attributionPosition="bottom-center">
        {grid
          ? <Background variant={BackgroundVariant.Lines} gap={26} lineWidth={1} color="color-mix(in srgb, var(--line) 10%, var(--bg))" />
          : !theme.family && <Background variant={BackgroundVariant.Dots} gap={18} size={1.25} color="color-mix(in srgb, var(--line) 38%, var(--bg))" />}
        {sequence && <SequenceBands graph={graph} />}
        {!snapshot && <>
          <Controls showInteractive={false} fitViewOptions={fit} />
          {!comparing && <MiniMap pannable zoomable style={mobile ? {width:114,height:80} : {width:174,height:112}}
            nodeComponent={native ? Preview : undefined} nodeColor={n => role(n.data, theme).color}
            maskColor="rgba(150,164,182,.17)" nodeBorderRadius={5} />}
        </>}
      </ReactFlow>
    </NativeSource.Provider>
  </section>
}
