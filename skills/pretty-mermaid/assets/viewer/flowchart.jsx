import React from 'react'
import dagre from '@dagrejs/dagre'
import { MarkerType } from '@xyflow/react'
import { flowStroke, role } from '../themes/roles.mjs'

export function connect(edge, nodes, theme) {
  const target = nodes.find(n => n.id === edge.target)
  const { kind } = role(target.data, theme)
  const stroke = flowStroke(theme, kind, edge.open, edge.thick)
  if (theme.family === 'linework') {
    const issue = kind === 'issue' && !edge.open
    return {
      id: edge.id, source: edge.source, target: edge.target,
      type: edge.crossing ? 'straight' : 'smoothstep', zIndex: issue ? -1 : 0, pathOptions: { borderRadius: 4 }, label: edge.label,
      labelBgPadding: [7, 4], labelBgBorderRadius: 3, labelBgStyle: { fill: theme.bg, stroke },
      labelStyle: { fontSize: 13, fontWeight: 650, fill: issue ? theme.error : theme.fg },
      markerEnd: edge.open ? undefined : { type: MarkerType.ArrowClosed, color: stroke, width: 15, height: 15 },
      style: { stroke, strokeWidth: edge.thick ? 3 : 1.75, strokeDasharray: edge.dotted ? '5 4' : undefined },
    }
  }
  const explorer = theme.family === 'explorer'
  return {
    id: edge.id, source: edge.source, target: edge.target,
    type: 'default', label: edge.label,
    labelBgPadding: [5, 3], labelBgBorderRadius: 5, labelBgStyle: { fill: theme.bg },
    labelStyle: explorer ? { fontSize: 13, fontWeight: 500, fill: theme.fg } : { fontSize: 12, fontWeight: 600, fill: stroke },
    markerEnd: edge.open ? undefined : { type: MarkerType.ArrowClosed, color: explorer ? theme.line : stroke,
      ...(explorer ? { width: 21, height: 21, markerUnits: 'userSpaceOnUse' } : { width: 13, height: 13 }) },
    style: { stroke, strokeOpacity: explorer && edge.thick ? 1 : .76, strokeWidth: edge.thick ? 3 : 2,
      strokeDasharray: edge.dotted ? '5 4' : undefined },
  }
}

// Reversing edge order between two ranks makes orthogonal connectors overlap.
// Use straight segments only between ranks with crossings.
function lineworkEdges(graph, g) {
  const axis = ['LR', 'RL'].includes(graph.direction) ? 'y' : 'x'
  const edges = graph.edges.map(e => ({ ...e }))
  const groups = Map.groupBy(edges, e => g.node(e.source).rank + ':' + g.node(e.target).rank)
  for (const group of groups.values()) {
    if (group.length < 2) continue
    const target = e => g.node(e.target)[axis]
    group.sort((a, b) => g.node(a.source)[axis] - g.node(b.source)[axis] || target(a) - target(b))
    if (group.some((e, i) => i && target(e) < target(group[i - 1]))) {
      for (const e of group) e.crossing = true
    }
  }
  return edges
}

export function flowchartLayout(graph, elements, theme) {
  const explorer = theme.family === 'explorer'
  const g = new dagre.graphlib.Graph({ multigraph: true })
  const wide = graph.nodes.length <= 4 && graph.edges.some(e => e.open)
  g.setGraph({ rankdir: graph.direction, nodesep: explorer ? 24 : 36,
    ranksep: explorer ? 48 : wide ? 210 : 104 })
  graph.nodes.forEach(({ id }, i) => {
    const card = elements[i]
    const box = card.getBoundingClientRect()
    const tab = explorer && card.querySelector('.folder-tab')
    const tabGap = tab && tab.offsetWidth < box.width / 2 - 4 ? tab.offsetHeight + 'px' : undefined
    g.setNode(id, { width: box.width, height: Math.ceil(box.height), tabGap })
  })
  // On vertical branches, React Flow centers labels halfway to the other endpoint.
  // Reserve twice their width in Dagre so neighboring labels still clear each other.
  const vertical = !['LR', 'RL'].includes(graph.direction)
  const labeled = graph.edges.filter(e => e.label)
  const outgoing = Map.groupBy(labeled, e => e.source)
  const incoming = Map.groupBy(labeled, e => e.target)
  let labelIndex = graph.nodes.length
  for (const e of graph.edges) {
    const label = e.label ? elements[labelIndex++] : null
    const branch = label && vertical && (outgoing.get(e.source).length > 1 || incoming.get(e.target).length > 1)
    g.setEdge(e.source, e.target, label ? {
      width: label.offsetWidth * (branch ? 2 : 1), height: label.offsetHeight, labelpos: 'c',
    } : {}, e.id)
  }
  dagre.layout(g)
  // Align card tops in each row because orthogonal edges turn halfway between cards.
  const tops = new Map()
  if (theme.family === 'linework' && ['TB', 'TD'].includes(graph.direction)) {
    for (const id of g.nodes()) {
      const { y, height } = g.node(id)
      tops.set(y, Math.min(tops.get(y) ?? Infinity, y - height/2))
    }
  }
  const nodes = graph.nodes.map(node => {
    const { x, y, width, height, tabGap } = g.node(node.id)
    const { role, title, note } = node.data
    return { ...node, width, position: { x: x - width/2, y: tops.get(y) ?? y - height/2 },
      data: { ...node.data, direction: graph.direction, tabGap },
      ariaLabel: [role, title, note].filter(Boolean).join(', ') }
  })
  const edges = theme.family === 'linework' ? lineworkEdges(graph, g) : graph.edges
  return { ...graph, nodes, edges, width: g.graph().width, height: g.graph().height }
}

export function FlowchartLabels({ graph, theme }) {
  return graph.edges.filter(e => e.label).map(e => {
    const { labelStyle, labelBgPadding: [x, y] } = connect(e, graph.nodes, theme)
    return <span key={e.id} style={{ display: 'block', width: 'max-content', padding: `${y}px ${x}px`, ...labelStyle }}>{e.label}</span>
  })
}
