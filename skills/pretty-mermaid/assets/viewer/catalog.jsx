import React, { useEffect, useRef, useState } from 'react'
import { Menu, Search } from 'lucide-react'
import { themes } from '../themes/index.mjs'
import { Lang, themeName, useText } from './context.mjs'
import './catalog.css'

function searchText({ id, group, title, source, diagramType, type }) {
  const keyword = source.split('\n').find(line => /^[a-z]/i.test(line) && !line.startsWith('config:'))
  return [id, group, title, keyword, diagramType ?? type].join(' ').toLowerCase()
}

export function Catalog({ graphs, sections, graph, themeId, onTheme, onLang, open, onOpen, brand }) {
  const lang = React.useContext(Lang)
  const t = useText()
  const [search, setSearch] = useState('')
  const query = search.trim().toLowerCase()
  const menu = useRef(null)
  const input = useRef(null)
  const nav = useRef(null)
  const gallery = Boolean(graphs[0].group)
  const prompt = gallery ? t('유형 또는 예제 검색', 'Search types or examples') : t('유형 또는 그림 검색', 'Search types or diagrams')
  const list = gallery ? t('예제 목록', 'Examples') : t('그림 목록', 'Diagrams')

  useEffect(() => {
    if (!open) return
    input.current.focus()
    const mobile = matchMedia('(max-width: 899px)')
    const close = () => onOpen(false)
    mobile.addEventListener('change', close)
    return () => {
      mobile.removeEventListener('change', close)
      menu.current?.focus()
    }
  }, [open, onOpen])

  useEffect(() => {
    const selected = nav.current.querySelector('[aria-current]')
    if (selected) selected.scrollIntoView({ block: 'nearest' })
    else setSearch('')
  }, [graph.id, lang, open])

  function keyDown(e) {
    if (e.nativeEvent.isComposing) return
    if (e.key === 'Enter' && e.target === input.current) nav.current.querySelector('a')?.click()
    if (e.key !== 'Escape') return
    if (search) setSearch('')
    else if (open) onOpen(false)
  }

  function link(page, text, attrs) {
    return <a key={page.id} href={'#' + encodeURIComponent(page.id)} title={page.title}
      aria-current={graph.id === page.id ? 'page' : undefined} onClick={() => onOpen(false)} {...attrs}>{text}</a>
  }
  const guides = []
  for (const [name, pages] of sections) {
    const matches = pages.filter(g => (t('00 디자인 가이드 색상 아이콘 ', '00 design guide colors icons ') + g.title).toLowerCase().includes(query))
    if (!matches.length) continue
    const active = graph.guide === name
    guides.push(<React.Fragment key={name}>
      <a className="guide-section" href={'#' + encodeURIComponent(matches[0].id)}
        data-active={active ? '' : undefined} data-count={matches.length} onClick={() => onOpen(false)}>{name}</a>
      {(active || query) && matches.map(g => link(g, g.title.slice(name.length + 3), { className: 'guide-page' }))}
    </React.Fragment>)
  }

  const entries = []
  let group
  graphs.forEach((g, i) => {
    if (query && !searchText(g).includes(query)) return
    if (g.group && g.group !== group) entries.push(<h2 key={'heading:' + i}>{g.group}</h2>)
    group = g.group
    entries.push(link(g, g.label || g.title, { 'data-number': String(i + 1).padStart(2, '0') }))
  })

  return <>
    <button id="menu" ref={menu} aria-label={list} aria-controls="catalog"
      aria-expanded={open} onClick={() => onOpen(!open)}><Menu size={22} /></button>
    <div id="backdrop" onClick={() => onOpen(false)} />
    <aside id="catalog" onKeyDown={keyDown}>
      <div className="brand">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
          <rect x="2" y="3" width="7" height="6" rx="1.6"/><rect x="15" y="15" width="7" height="6" rx="1.6"/>
          <path d="M9 6h6a4 4 0 0 1 4 4v1M15 18H9a4 4 0 0 1-4-4v-1"/>
        </svg>
        {brand}<span>{graphs.length}</span>
      </div>
      <div className="palette" role="group" aria-label={t('테마 바로 가기', 'Themes')}>
        {Object.entries(themes).map(([id, theme]) => <button key={id} data-id={id} aria-pressed={id === themeId}
          style={{ '--tile-bg': theme.bg, '--tile-accent': theme.accent, '--tile-result': theme.result, '--tile-warning': theme.warning }}
          onClick={() => { onTheme(id); onOpen(false) }}>{themeName(theme, t)}</button>)}
      </div>
      <div className="langs" role="group" aria-label={t('언어', 'Language')}>
        {Object.entries({ en: 'English', ko: '한국어' }).map(([id, name]) => <button key={id} lang={id} aria-pressed={id === lang}
          onClick={() => { onLang(id); onOpen(false) }}>{name}</button>)}
      </div>
      <label className="search">
        <Search size={17} />
        <input type="search" ref={input} placeholder={prompt} aria-label={prompt} value={search} onChange={e => setSearch(e.target.value)} />
      </label>
      <nav ref={nav} aria-label={gallery ? t('유형별 예제', 'Examples by type') : list}>
        {!!guides.length && <details className="guide-menu" open={!!graph.guide || !!query}>
          <summary data-number="00">{t('디자인 가이드', 'Design guide')}</summary>
          {guides}
        </details>}
        {entries}
        {!guides.length && !entries.length && (gallery ? t('일치하는 예제가 없습니다.', 'No matching examples.') : t('일치하는 그림이 없습니다.', 'No matching diagrams.'))}
      </nav>
    </aside>
  </>
}
