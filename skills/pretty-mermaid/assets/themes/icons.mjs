import { __iconNode as alert } from 'lucide-react/dist/esm/icons/triangle-alert.mjs'
import { __iconNode as book } from 'lucide-react/dist/esm/icons/book-open-text.mjs'
import { __iconNode as bot } from 'lucide-react/dist/esm/icons/bot.mjs'
import { __iconNode as braces } from 'lucide-react/dist/esm/icons/braces.mjs'
import { __iconNode as check } from 'lucide-react/dist/esm/icons/circle-check.mjs'
import { __iconNode as compass } from 'lucide-react/dist/esm/icons/compass.mjs'
import { __iconNode as file } from 'lucide-react/dist/esm/icons/file-text.mjs'
import { __iconNode as flag } from 'lucide-react/dist/esm/icons/flag.mjs'
import { __iconNode as flask } from 'lucide-react/dist/esm/icons/flask-conical.mjs'
import { __iconNode as fork } from 'lucide-react/dist/esm/icons/git-fork.mjs'
import { __iconNode as layers } from 'lucide-react/dist/esm/icons/layers.mjs'
import { __iconNode as bulb } from 'lucide-react/dist/esm/icons/lightbulb.mjs'
import { __iconNode as monitor } from 'lucide-react/dist/esm/icons/monitor.mjs'
import { __iconNode as network } from 'lucide-react/dist/esm/icons/network.mjs'
import { __iconNode as search } from 'lucide-react/dist/esm/icons/search.mjs'
import { __iconNode as target } from 'lucide-react/dist/esm/icons/target.mjs'
import { __iconNode as user } from 'lucide-react/dist/esm/icons/user-round.mjs'
import { __iconNode as database } from 'lucide-react/dist/esm/icons/database.mjs'
import { __iconNode as component } from 'lucide-react/dist/esm/icons/component.mjs'
import { __iconNode as table } from 'lucide-react/dist/esm/icons/table-2.mjs'
import { __iconNode as clipboard } from 'lucide-react/dist/esm/icons/clipboard-check.mjs'
import { __iconNode as box } from 'lucide-react/dist/esm/icons/box.mjs'
import { __iconNode as server } from 'lucide-react/dist/esm/icons/server.mjs'
import { __iconNode as disk } from 'lucide-react/dist/esm/icons/hard-drive.mjs'
import { __iconNode as cloud } from 'lucide-react/dist/esm/icons/cloud.mjs'
import { __iconNode as globe } from 'lucide-react/dist/esm/icons/globe.mjs'
import { __iconNode as folder } from 'lucide-react/dist/esm/icons/folder.mjs'
import { __iconNode as zap } from 'lucide-react/dist/esm/icons/zap.mjs'
import { __iconNode as inbox } from 'lucide-react/dist/esm/icons/inbox.mjs'
import { __iconNode as dot } from 'lucide-react/dist/esm/icons/circle-dot.mjs'

// Cards render these role and shape icons with React and Mermaid renders them as SVG elements.
export const icons = {
  start: flag, source: file, goal: target, plan: bulb, task: compass, decision: fork, fact: flask, issue: alert,
  result: check, screen: monitor, actor: user, participant: layers, question: user, answer: bot, search,
  response: braces, lookup: network, notes: book, state: dot, database, point: dot,
  class: component, entity: table, requirement: clipboard, element: box, system: server, container: box, component, queue: inbox, disk, cloud, internet: globe, folder, event: zap,
}

export const iconFor = kind => Object.hasOwn(icons, kind) ? icons[kind] : layers

export function iconSvg(kind, element) {
  const svg = element('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
    'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
  for (const [tag, { key, ...attributes }] of iconFor(kind)) svg.append(element(tag, attributes))
  return svg
}
