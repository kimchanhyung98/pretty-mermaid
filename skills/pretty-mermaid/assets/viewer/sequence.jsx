import React from 'react'
import { Handle, ViewportPortal } from '@xyflow/react'
import { radius } from '../themes/card.mjs'
import { role } from '../themes/roles.mjs'
import { Card, RoleIcon } from './cards.jsx'
import { Theme } from './context.mjs'

const laneName = data => data.title || data.note || data.role

function pitchFor(graph, explorer) {
  if (explorer) return 232
  return graph.nodes.length <= 3 ? 366 : 316
}

function MessageLabel({self, left, label}) {
  return <div className={'message-label' + (self ? ' internal' : '') + (left ? ' left' : '')}>
    <b>{label}</b>
  </div>
}

function Branch({first, label, last, style}) {
  const explorer = React.useContext(Theme).family === 'explorer'
  return <div className={'branch' + (first ? ' first' : '') + (last ? ' last' : '') + (explorer ? ' explorer' : '')} style={style}>
    {first && <b>alt</b>}{label && <span>[{label}]</span>}
  </div>
}

function branchWidth(graph, pitch) {
  return Math.max(1, graph.nodes.length - 1) * pitch + 48
}

// Wrap labels at their actual width before computing row height.
export function SequenceLabels({graph}) {
  const explorer = React.useContext(Theme).family === 'explorer'
  const pitch = pitchFor(graph, explorer)
  const width = branchWidth(graph, pitch)
  return graph.events.map((event, index) => {
    const edge = graph.edges[event.index]
    if (!edge) return <Branch key={index} first={event.kind === 'ALT_START'} label={event.label} style={{width}} />
    const self = edge.source === edge.target
    return <div key={index} style={{width: pitch - (self ? 70 : 14)}}>
      <MessageLabel self={self} label={edge.label} />
    </div>
  })
}

export function sequenceLayout(graph, elements, explorer) {
  const count = graph.nodes.length
  const cards = Array.from(elements).slice(0, count)
  const width = cards[0].offsetWidth
  const header = Math.max(...cards.map(card => card.offsetHeight))
  const pitch = pitchFor(graph, explorer)
  const branchBounds = { left: width / 2 - 24, width: branchWidth(graph, pitch) }
  const nodes = graph.nodes.map((node, i) => ({
    ...node, width: count === 1 ? width + pitch : width, position: { x: i * pitch, y: 0 },
    data: { ...node.data, ports: [], header },
    ariaLabel: [node.data.role, node.data.title, node.data.note].filter(Boolean).join(', ')
  }))
  const actors = new Map(nodes.map(node => [node.id, node]))
  const edges = [], bands = []
  let y = header + 12
  let branch = null, tint = null
  for (const [i, event] of graph.events.entries()) {
    const labelHeight = elements[count + i].offsetHeight
    if (event.kind === 'ALT_START' || event.kind === 'ALT_ELSE') {
      if (branch) branch.height = y - branch.y
      const height = Math.max(36, labelHeight + 4)
      branch = { y, label: event.label, height, first: event.kind === 'ALT_START' }
      bands.push(branch)
      y += height
    } else if (event.kind === 'ALT_END') {
      if (branch) {
        branch.height = y - branch.y
        branch.last = true
      }
      branch = null
      y += 10
    } else if (event.kind === 'RECT_START') {
      tint = {y, fill: event.label}
      bands.push(tint)
    } else if (event.kind === 'RECT_END') {
      tint.height = y - tint.y
      tint = null
    } else {
      const e = graph.edges[event.index]
      const self = e.source === e.target
      const from = actors.get(e.source), to = actors.get(e.target)
      const seq = String(event.index + 1)
      const sourceHandle = e.id + '-out', targetHandle = e.id + '-in'
      const label = Math.max(24, labelHeight + 4)
      const start = y + (self ? 17 : label + 10)
      from.data.ports.push({id: sourceHandle, y: start, type: 'source'})
      to.data.ports.push({id: targetHandle, y: self ? start + label + 2 : start, type: 'target'})
      edges.push({ ...e, type: 'message', sourceHandle, targetHandle, zIndex: 2,
        data: { to: to.data, self, seq, dotted: e.dotted, pitch, label, left: self && count > 1 && from === nodes.at(-1) },
        ariaLabel: seq + '. ' + laneName(from.data) + ' → ' + laneName(to.data) + ', ' + e.label })
      y += label + (self ? 36 : 28)
    }
  }
  const height = y + (explorer ? 14 : 58)
  for (const node of nodes) node.height = height
  return { ...graph, nodes, edges, bands, branchBounds, height, width: width + Math.max(1, count-1)*pitch }
}

export function Lane({id, data, height}) {
  const theme = React.useContext(Theme)
  const {kind, color} = role(data, theme)
  return <div className="lane" style={{'--tone':color, height, '--header': data.header+'px'}}>
    <Card id={id} data={data} measuring />
    <div className="lifeline" />
    {theme.family !== 'explorer' && <div className="endpoint"><RoleIcon kind={kind} size={16} /><span>{laneName(data)}</span></div>}
    {data.ports.map(port => <Handle key={port.id} type={port.type} id={port.id} position="right"
      style={{top:port.y,left:'50%',width:0,height:0,minWidth:0,minHeight:0,opacity:0,border:0,transform:'none'}} />)}
  </div>
}

export function Message({sourceX:x, sourceY:y, targetX:tx, targetY:ty, data, label, style}) {
  const { self, seq, dotted, pitch, label: height, left } = data
  const dir = left || tx > x ? 1 : -1
  const theme = React.useContext(Theme)
  // Match the SVG view by coloring messages by recipient and numbering them at the sender.
  const tone = theme.family ? theme.line : role(data.to, theme).color
  const chip = Math.max(22, 12 + seq.length * 8)
  const tip = tx - dir * 3
  const end = tip - dir * 7
  const line = self
    ? `M${x} ${y} h${-dir*36} q${-dir*10} 0 ${-dir*10} 10 V${ty-10} q0 10 ${dir*10} 10 H${end}`
    : `M${x} ${y} H${end}`
  const w = pitch - (self ? 70 : 14)
  const lx = self ? (left ? x - 61 - w : x + 61) : (x + tx - w) / 2
  return <g className="signal" style={{...style,'--ink':tone}}>
    <path d={line} strokeWidth="16" fill="none" stroke="transparent" pointerEvents="stroke"/>
    <path className="react-flow__edge-path" d={line} style={{stroke:tone,strokeWidth:2,
      strokeDasharray:dotted ? '3 3' : undefined}} />
    <rect className="mf-number" x={x-chip/2} y={y-9} width={chip} height={18} rx={radius(theme,7)}/>
    <text className="sequenceNumber" x={x} y={y} textAnchor="middle" dominantBaseline="central">{seq}</text>
    <path className="message-head" d={'M'+tip+' '+ty+' l'+(-dir*9)+' -4.5 v9 Z'} fill={tone}/>
    <foreignObject x={lx} y={self ? y+1 : y-height-6} width={w} height={height}>
      <MessageLabel self={self} left={left} label={label} />
    </foreignObject>
  </g>
}

export function SequenceBands({ graph }) {
  return <ViewportPortal>
    <div className="bands" style={{width: graph.width}}>
      {graph.bands.map(({y, height, fill, label, first, last}, i) =>
        fill ? <div key={i} className="tint" style={{top:y, height, backgroundColor:fill}} />
          : <Branch key={i} first={first} label={label} last={last} style={{top:y, height, ...graph.branchBounds}} />)}
    </div>
  </ViewportPortal>
}
