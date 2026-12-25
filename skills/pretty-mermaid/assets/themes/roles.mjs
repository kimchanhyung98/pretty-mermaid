// Cards and Mermaid SVG share role names and colors.
const tones = {
  start: 'muted', source: 'muted', goal: 'result', plan: 'violet', task: 'accent', decision: 'warning',
  fact: 'warning', issue: 'error', result: 'result', screen: 'result', actor: 'accent', participant: 'violet',
  question: 'accent', answer: 'violet', search: 'result', response: 'violet', lookup: 'warning', notes: 'result',
}
const aliases = {
  '시작점': 'start', '원본': 'source', '목표': 'goal', '기획': 'plan', '작업': 'task',
  '조건': 'decision', '사실': 'fact', '문제': 'issue', '결과': 'result', '화면': 'screen',
  '액터': 'actor', '참여자': 'participant', '질문': 'question', '답변': 'answer',
  '자료 조회': 'search', '응답 처리': 'response', '후보 조회': 'lookup', '노트 검색': 'notes',
  '지금': 'start', '할 일': 'plan', '하는 일': 'task', '끝난 일': 'result',
  action: 'task', condition: 'decision', problem: 'issue', output: 'result',
}
// Linework uses red for issues, green for results, and orange for caution.
const lineworkRoles = { decision: 'violet', plan: 'warning' }
const explorerRoles = new Map([
  ['decision', 'violet'], ['now', 'warning'], ['todo', 'warning'], ['지금', 'warning'],
  ['할 일', 'warning'], ['done', 'result'],
])

// Assign colors in order to groups, participants, and states without roles.
export function laneColors(theme) {
  if (theme.family === 'linework') return theme.series.split(',')
  const order = theme.family === 'explorer' ? ['accent', 'warning', 'violet', 'result', 'error']
    : ['accent', 'violet', 'result', 'warning', 'error']
  return order.map(name => theme[name])
}

export function role({ role: name, lane }, theme) {
  const label = name?.toLowerCase() ?? ''
  const kind = Object.hasOwn(aliases, label) ? aliases[label] : /^[a-z]+$/.test(label) ? label : 'custom'
  const known = Object.hasOwn(tones, kind)
  const tone = known ? tones[kind] : 'muted'
  const generic = kind === 'participant' || kind === 'actor' || !known
  const lanes = laneColors(theme)
  if (lane != null && (generic || theme.family === 'explorer')) return { name, kind, color: lanes[lane % lanes.length] }
  const color = theme.family === 'explorer' ? explorerRoles.get(label) ?? explorerRoles.get(kind) ?? tone
    : theme.family === 'linework' && Object.hasOwn(lineworkRoles, kind) ? lineworkRoles[kind] : tone
  return { name, kind, color: theme[color] }
}

// Keep the same connection color across groups and layout engines.
export function flowStroke(theme, kind, open, thick) {
  if (theme.family === 'explorer') return thick ? theme.warning : theme.line
  if (theme.family === 'linework') return kind === 'issue' && !open ? theme.error : theme.line
  if (open) return theme.violet
  if (kind === 'decision') return theme.warning
  if (kind === 'issue') return theme.error
  return kind === 'result' || kind === 'screen' ? theme.result : theme.accent
}
