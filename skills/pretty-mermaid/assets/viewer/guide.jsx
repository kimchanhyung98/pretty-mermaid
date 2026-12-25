import React, { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Icon } from 'lucide-react'
import { icons } from '../themes/icons.mjs'
import { role } from '../themes/roles.mjs'
import { themeName, useText } from './context.mjs'
import './guide.css'

const colors = {
  bg: ['캔버스 배경', 'Canvas background'], surface: ['카드 바탕', 'Card surface'], fg: ['제목과 본문', 'Titles and text'],
  muted: ['설명과 ID', 'Notes and IDs'], border: ['테두리와 구분선', 'Borders and dividers'],
  line: ['연결선과 눈금', 'Connectors and ticks'], accent: ['작업과 강조', 'Tasks and highlights'],
  violet: ['참여자와 답변', 'Participants and answers'], result: ['결과와 목표', 'Results and goals'],
  warning: ['주의와 사실', 'Warnings and facts'], error: ['문제와 실패', 'Issues and failures'], tabInk: ['탭 안의 글자', 'Tab text'],
}

// Compare at the default scale of a flowchart card with all three fields.
const families = { default: ['기본', 'Default'], explorer: ['탐색기', 'Explorer'], linework: ['라인워크', 'Linework'] }
const rules = [
  [['용도', 'Best for'], ['아이콘으로 역할을 찾을 때', 'Finding roles by icon'],
    ['여러 단계를 좁은 공간에 담을 때', 'Fitting many steps into a small space'], ['색 머리글로 역할을 구분할 때', 'Telling roles apart by colored headers']],
  [['제목 크기 / 굵기', 'Title size / weight'], '17 / 650', '14 / 650', '18 / 700'],
  [['내용 크기', 'Note size'], 14, 12, 14.5],
  [['모서리 반경', 'Corner radius'], 15, 4, 5],
  [['왼쪽 / 오른쪽 여백', 'Left / right padding'], '16 / 16', '15 / 14', '14 / 14'],
  [['카드 / 단계 간격', 'Card / step gap'], '36 / 104', '24 / 48', '36 / 104'],
  [['일반선 / 굵은 선', 'Normal / thick line'], '2 / 3', '2 / 3', '1.75 / 3'],
]

function DesignRules({ theme }) {
  const t = useText()
  const selected = theme.family ?? 'default'
  return <details className="design-rules">
    <summary>{t('디자인 기준 · 테마별 글자, 간격, 선 굵기 비교', 'Design specs · Text, spacing, and line widths by theme')}</summary>
    <p>{t('타이틀과 제목, 내용을 모두 입력한 흐름도 카드 기준입니다. 단위는 확대 전의 px이며 글자 굵기는 숫자로 표시합니다.',
      'Values are for a flowchart card with a role, title, and note, in px before zooming. Font weights are unitless.')}</p>
    <table>
      <thead><tr><th scope="col">{t('항목', 'Item')}</th>{Object.entries(families).map(([key, name]) =>
        <th key={key} scope="col" className={selected === key ? 'active' : undefined}>{t(...name)}</th>)}</tr></thead>
      <tbody>{rules.map(([label, ...values]) => <tr key={label[0]}>
        <th scope="row">{t(...label)}</th>
        {values.map((value, i) => <td key={i}>{Array.isArray(value) ? t(...value) : value}</td>)}
      </tr>)}</tbody>
    </table>
    <p>{t('차트 제목은 20px과 굵기 700, 번호와 ID는 12px, 연결선은 2px을 기준으로 합니다. 그림의 종류와 배치에 따라 달라집니다.',
      'Chart titles are 20px at weight 700, numbers and IDs are 12px, and connectors are 2px. Values vary by diagram type and layout.')}</p>
  </details>
}

const iconNames = {
  start: ['시작점', 'Start'], source: ['원본', 'Source'], goal: ['목표', 'Goal'], plan: ['기획', 'Plan'],
  task: ['작업', 'Task'], decision: ['조건', 'Decision'], fact: ['사실', 'Fact'], issue: ['문제', 'Issue'],
  result: ['결과', 'Result'], screen: ['화면', 'Screen'], actor: ['액터', 'Actor'], participant: ['참여자', 'Participant'],
  question: ['질문', 'Question'], answer: ['답변', 'Answer'], search: ['자료 조회', 'Search'], response: ['응답 처리', 'Response'],
  lookup: ['후보 조회', 'Lookup'], notes: ['노트 검색', 'Notes'], state: ['상태', 'State'], database: ['데이터베이스', 'Database'],
  point: ['시작과 끝', 'Start and end'], class: ['클래스', 'Class'], entity: ['개체', 'Entity'],
  requirement: ['요구사항', 'Requirement'], element: ['요소', 'Element'], system: ['시스템', 'System'],
  container: ['컨테이너', 'Container'], component: ['컴포넌트', 'Component'], queue: ['큐', 'Queue'], disk: ['디스크', 'Disk'],
  cloud: ['클라우드', 'Cloud'], internet: ['인터넷', 'Internet'], folder: ['폴더', 'Folder'], event: ['이벤트', 'Event'],
}

function Swatches({ theme }) {
  const t = useText()
  const tones = Object.entries(colors).filter(([key]) => theme[key]).map(([key, name]) => [t(...name), theme[key]])
  theme.series?.split(',').forEach((color, i) => tones.push([t('계열 ', 'Series ') + (i + 1), color]))
  return <section>
    <h3>{t('색상', 'Colors')}</h3>
    <p>{t('기본 테마에서 조건은 주황, 기획은 보라입니다. 탐색기에서는 둘 다 보라입니다. 라인워크에서는 조건은 보라, 기획은 주황입니다.',
      'Decision is orange and Plan is purple in the default themes. Both are purple in Explorer. In Linework, Decision is purple and Plan is orange.')}</p>
    <div className="tones">
      {tones.map(([label, color]) => <div key={label}>
        <i style={{ background: color }} />{label}<code>{color}</code>
      </div>)}
    </div>
    <h3>{t('역할과 도형 아이콘', 'Role and shape icons')}</h3>
    <p>{t('역할과 도형에 따라 스킬이 선택하는 아이콘입니다. 탐색기는 카드의 색 띠와 탭으로 역할을 구분합니다.',
      'The skill picks an icon for each role and shape. Explorer tells roles apart by the color bar and tab on each card.')}</p>
    <p>{t('타이틀에 지금, 할 일, 하는 일, 끝난 일을 쓸 수 있습니다. action, condition, problem, output은 각각 작업, 조건, 문제, 결과로 인식합니다.',
      'You can also use action, condition, problem, and output as roles. They match Task, Decision, Issue, and Result.')}</p>
    <div className="marks">
      {Object.entries(icons).map(([kind, icon]) => <div key={kind}>
        <Icon iconNode={icon} color={role({ role: kind }, theme).color} />
        <span>{iconNames[kind] ? t(...iconNames[kind]) : kind}<code>{kind}</code></span>
      </div>)}
    </div>
  </section>
}

function Tools({ graph, pages, theme, name }) {
  const t = useText()
  const index = pages.indexOf(graph)
  const dialog = useRef(null)
  const [open, setOpen] = useState(false)
  function showColors() {
    setOpen(true)
    dialog.current.showModal()
  }
  function go(i) { location.hash = encodeURIComponent(pages[i].id) }
  return <>
    <div id="guide-tools">
      <h2>{graph.title.slice(graph.guide.length + 3)}</h2>
      <div className="guide-pager">
        <button title={t('이전 예제', 'Previous example')} aria-label={t('이전 예제', 'Previous example')} disabled={!index} onClick={() => go(index - 1)}>‹</button>
        <span>{index + 1} / {pages.length}</span>
        <button title={t('다음 예제', 'Next example')} aria-label={t('다음 예제', 'Next example')} disabled={index === pages.length - 1} onClick={() => go(index + 1)}>›</button>
      </div>
      <button className="show-colors" onClick={showColors}><i />{t('색상과 아이콘', 'Colors and icons')}</button>
      {graph.detail === 'rules' && <DesignRules theme={theme} />}
    </div>
    <dialog id="guide-colors" aria-label={t('테마 색상과 아이콘', 'Theme colors and icons')} ref={dialog} onClose={() => setOpen(false)}>
      <header><strong>{name}</strong><button aria-label={t('닫기', 'Close')} onClick={() => dialog.current.close()}>×</button></header>
      {open && <Swatches theme={theme} />}
    </dialog>
  </>
}

const lineNotes = {
  default: ['기본 테마는 도착점의 역할에 따라 화살표 색을 정하고 방향 없는 선은 보라로 표시합니다.',
    'The default themes color arrows by the role they point to and draw undirected lines in purple.'],
  explorer: ['탐색기는 굵은 선을 주황색으로 강조합니다.', 'Explorer highlights thick lines in orange.'],
  linework: ['라인워크는 문제로 향하는 화살표를 빨강으로 강조합니다.', 'Linework highlights arrows that point to an issue in red.'],
}

function Source({ graph, theme }) {
  const t = useText()
  const source = useRef(null)
  const [label, setLabel] = useState(['복사', 'Copy'])
  useLayoutEffect(() => {
    source.current.closest('#workspace').scrollTop = 0
  }, [])
  async function copy() {
    try {
      await navigator.clipboard.writeText(graph.source)
      setLabel(['복사됨', 'Copied'])
    } catch {
      if (!source.current) return
      const range = document.createRange()
      range.selectNodeContents(source.current)
      const selection = getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      setLabel(['선택한 원문을 복사하세요', 'Copy the selected source'])
    }
  }
  return <div id="guide-source">
    <div><strong>{t('Mermaid 원문', 'Mermaid source')}</strong><span>{graph.note}
      {graph.detail === 'lines' && ' ' + t(...lineNotes[theme.family ?? 'default'])}
    </span><button onClick={copy}>{t(...label)}</button></div>
    <pre tabIndex={0} ref={source}>{graph.source}</pre>
  </div>
}

// Cap the initial preview at 100%. Allow click or keyboard zoom for long diagrams.
function Original({ image, title, svg }) {
  const t = useText()
  const [zoom, setZoom] = useState(false)
  const size = useMemo(() => {
    const { width, height } = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement.viewBox.baseVal
    return { width, height }
  }, [svg])
  const scale = zoom ? 1.5 : 1
  return <button type="button" aria-pressed={zoom} aria-label={t('Mermaid 원본 확대', 'Enlarge the Mermaid original')} onClick={() => setZoom(!zoom)}
    style={{ width: size.width * scale, height: size.height * scale }}>
    <img alt={'Mermaid · ' + title} src={image} />
  </button>
}

export function Guide({ graph, sections, theme, original }) {
  const t = useText()
  const name = themeName(theme, t)
  const image = useMemo(() => original && 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(original), [original])
  return <>
    {graph.guide && <Tools graph={graph} pages={sections.get(graph.guide)} theme={theme} name={name} />}
    <div id="before-title">Mermaid</div>
    <div id="after-title">{name}</div>
    <div id="original">
      {original === undefined ? '…'
        : image && graph.guide ? <Original image={image} title={graph.title} svg={original} />
        : image ? <img alt={'Mermaid · ' + graph.title} src={image} />
        : /^\s*stateDiagram\s*$/m.test(graph.source)
          ? t('Mermaid 11.17.2에서 이 구형 상태도를 그리지 못했습니다. 테마 보기에서는 stateDiagram-v2로 표시합니다.',
            'Mermaid 11.17.2 could not draw this legacy state diagram. The themed view shows it as stateDiagram-v2.')
          : t('이 원문은 Mermaid 기본 보기에서 표시할 수 없습니다.', 'Mermaid cannot show this source in its default view.')}
    </div>
    <Source key={graph.id} graph={graph} theme={theme} />
  </>
}
