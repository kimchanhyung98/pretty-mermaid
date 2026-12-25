import React, { useEffect, useInsertionEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { CodeXml, Grid3x3, RotateCcw, X } from 'lucide-react'
import '@xyflow/react/dist/style.css'
import './style.css'
import '../themes/explorer/style.css'
import '../themes/linework/style.css'
import { translate } from '../lang.mjs'
import { themes, gridFor } from '../themes/index.mjs'
import { Comparing, Grid, Lang, Theme, initialGrid, initialTheme, snapshot } from './context.mjs'
import { Catalog } from './catalog.jsx'
import { Comparison, View } from './render.jsx'
import { guide } from './guide-data.mjs'

const graphs = JSON.parse(document.getElementById('graphs').textContent)
const gallery = Boolean(graphs[0].group)
const brand = 'Pretty Mermaid'
const params = new URLSearchParams(location.search)
const defaultLang = document.documentElement.lang

// Only guide examples have translations under the same ID. Keep all user diagrams visible in either language.
function catalog(lang) {
  const list = gallery ? graphs.filter(g => g.lang === lang) : graphs
  const pages = new Map(list.map(g => [g.id, g]))
  const sections = new Map()
  // Use the reserved ~ prefix for guide links that collide with a user ID such as guide.mmd.
  if (!snapshot) guide[lang].forEach(({ section, title, ...example }, i) => {
    const key = i ? 'guide-' + i : 'guide'
    const id = pages.has(key) ? '~' + key : key
    const page = { ...example, id, guide: section, title: section + ' · ' + title, lang }
    if (!sections.has(section)) sections.set(section, [])
    sections.get(section).push(page)
    pages.set(id, page)
  })
  return { graphs: list, pages, sections }
}
const catalogs = { en: catalog('en'), ko: catalog('ko') }

function readHash() {
  try {
    return decodeURIComponent(location.hash.slice(1)).normalize('NFC')
  } catch {
    // Treat malformed percent escapes like an unknown diagram ID.
    return ''
  }
}

function readLanguage() {
  const requested = new URLSearchParams(location.search).get('lang')
  return Object.hasOwn(catalogs, requested) ? requested : defaultLang
}

function App() {
  const requested = params.get('theme')
  const [themeId, setTheme] = useState(!snapshot && Object.hasOwn(themes, requested) ? requested : initialTheme)
  const theme = themes[themeId]
  const [gridChoice, setGrid] = useState(!snapshot && ['on', 'off'].includes(params.get('grid')) ? params.get('grid') : initialGrid)
  const grid = gridFor(theme, gridChoice ? gridChoice === 'on' : null)
  const [lang, setLang] = useState(readLanguage)
  const t = translate(lang)
  const [hash, setHash] = useState(readHash)
  const { graphs, pages, sections } = catalogs[lang]
  const graph = pages.get(hash) ?? graphs[0]
  const [revision, reset] = useState(0)
  const [menu, setMenu] = useState(false)
  const [compare, setCompare] = useState(false)
  const comparing = !!graph.guide || compare
  const source = useRef(null)

  function changeLanguage(next) {
    if (gallery) {
      const url = new URL(location.href)
      url.searchParams.set('lang', next)
      history.replaceState(null, '', url)
    }
    setLang(next)
  }

  useInsertionEffect(() => {
    const root = document.documentElement
    root.dataset.theme = themeId
    root.style.colorScheme = theme.mode
    for (const [key, value] of Object.entries(theme)) {
      if (value.startsWith('#')) root.style.setProperty('--' + key, value)
    }
  }, [themeId])
  useEffect(() => {
    const change = () => {
      setHash(readHash())
      if (gallery) setLang(readLanguage())
    }
    addEventListener('hashchange', change)
    // Navigating between languages can change the query and fragment together.
    if (gallery) addEventListener('popstate', change)
    return () => {
      removeEventListener('hashchange', change)
      if (gallery) removeEventListener('popstate', change)
    }
  }, [])
  useEffect(() => {
    document.documentElement.lang = lang
    document.title = graph.title + ' · ' + brand
  }, [graph, lang])

  // Within a card theme family, change only colors to preserve the user's positions and zoom.
  const layout = graph.guide || graph.type === 'native' ? themeId : theme.family ?? 'default'
  const drawing = <View key={[graph.id, graph.lang, revision, layout].join(':')} graph={graph} themeId={themeId} />
  return <Lang.Provider value={snapshot ? graph.lang : lang}><Theme.Provider value={theme}><Grid.Provider value={grid}>
    {snapshot ? drawing : <>
      <Catalog graphs={graphs} sections={sections} graph={graph} brand={brand}
        themeId={themeId} onTheme={setTheme} onLang={changeLanguage} open={menu} onOpen={setMenu} />
      <main id="workspace" className={comparing ? 'compare' : ''} inert={menu}>
        <header>
          <h1 id="title">{graph.guide ? '00 · ' + t('디자인 가이드', 'Design guide') + ' / ' + graph.guide : graph.title}</h1>
          {!graph.guide && <button className="compare-toggle" aria-pressed={compare}
            onClick={() => setCompare(!compare)}>{t('Mermaid 비교', 'Compare')}</button>}
          <button title={t('격자 배경', 'Grid background')} aria-pressed={grid} onClick={() => setGrid(grid ? 'off' : 'on')}><Grid3x3 /></button>
          {!comparing && <button title={t('머메이드 원문 보기', 'View Mermaid source')} onClick={() => source.current.showModal()}><CodeXml /></button>}
          <button title={t('초기 배치로 복원', 'Reset layout')} onClick={() => reset(revision+1)}><RotateCcw /></button>
        </header>
        <dialog ref={source} aria-label={t('머메이드 원문', 'Mermaid source')}>
          <header><strong>{graph.title}</strong><button title={t('닫기', 'Close')} onClick={() => source.current.close()}><X /></button></header>
          <pre>{graph.source}</pre>
        </dialog>
        <Comparing.Provider value={comparing}>{drawing}</Comparing.Provider>
        {comparing && <Comparison key={graph.id + ':' + graph.lang} graph={graph} sections={sections} theme={theme} />}
      </main>
    </>}
  </Grid.Provider></Theme.Provider></Lang.Provider>
}

createRoot(document.getElementById('app')).render(<App />)
