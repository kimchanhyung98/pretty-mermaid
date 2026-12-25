import React from 'react'
import { Handle } from '@xyflow/react'
import { Icon } from 'lucide-react'
import { iconFor } from '../themes/icons.mjs'
import { role } from '../themes/roles.mjs'
import { Theme } from './context.mjs'

export const RoleIcon = ({ kind, size }) => <Icon size={size} iconNode={iconFor(kind)} />

export function Card({ id, data, measuring = false }) {
  const theme = React.useContext(Theme)
  const { name, kind, color } = role(data, theme)
  const folder = theme.family === 'explorer'
  const content = <>{data.title && <strong>{data.title}</strong>}{data.note && <p>{data.note}</p>}</>
  const solo = !data.title && !data.note
  const [input, output] = { LR: ['left','right'], RL: ['right','left'], BT: ['bottom','top'] }[data.direction] ?? ['top','bottom']
  return <article className={'card' + (folder ? ' folder' : '') + (data.hit ? ' hit' : '') + (data.off ? ' off' : '') +
    (solo ? ' solo' : !data.hasTab && !folder ? ' compact' : '')}
    style={{ '--tone': data.off ? theme.muted : color, '--tab-gap': data.tabGap }}>
    {!measuring && <Handle type="target" position={input} />}
    {folder ? data.hasTab && <span className="folder-tab">{name}</span> : data.hasTab ? <div className="meta">
      <span className="badge"><i><RoleIcon kind={kind} /></i>{name}</span>
      {!solo && <span>#{id}</span>}
    </div> : <span className="badge"><i><RoleIcon kind={kind} /></i></span>}
    {!solo && (folder ? <div className="folder-face">{content}</div> : data.hasTab ? content : <div>{content}</div>)}
    {!measuring && <Handle type="source" position={output} />}
  </article>
}
