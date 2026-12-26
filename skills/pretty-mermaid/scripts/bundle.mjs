import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { gzipSync } from 'node:zlib'
import { translate } from '../assets/lang.mjs'
import { mermaidConfig } from '../assets/themes/index.mjs'
import { guide } from '../assets/viewer/guide-data.mjs'
import { assets, scripts } from './runtime.mjs'

export const iconCredit = 'Font Awesome Free 7 by Dave Gandy (https://github.com/FortAwesome/Font-Awesome) via Iconify, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/)'

// Collect only referenced icons and register each icon set in one batch.
function iconPacks(items, require) {
  const styles = { fa: ['solid', 'brands'], fas: ['solid'], far: ['regular'], fab: ['brands'] }
  const packs = new Map()
  for (const { id, source, lang } of items) {
    for (const [code, prefix, name] of source.matchAll(/\b(fa[bklrs]?):fa-([\w-]+)/g)) {
      const set = styles[prefix]?.map(style => require('@iconify-json/fa7-' + style + '/icons.json'))
        .find(set => Object.hasOwn(set.icons, name))
      if (!set) {
        console.warn('[' + id + '] ' + translate(lang)('무료 아이콘 묶음에서 도안을 찾을 수 없습니다. ',
          'Icon unavailable in the free icon sets: ') + code)
        continue
      }
      if (!packs.has(prefix)) packs.set(prefix, { prefix, icons: {} })
      packs.get(prefix).icons[name] = { width: set.width, height: set.height, ...set.icons[name] }
    }
  }
  return [...packs].map(([name, icons]) => ({ name, icons }))
}

function bundleScript(runtime, require, entry) {
  // Resolve packages from the skill's installation to isolate React and JSX from the parent project.
  const packages = Object.keys(require('./package.json').devDependencies)
  const alias = Object.fromEntries(packages.map(name => [name, join(runtime, 'node_modules', name)]))
  return require('esbuild').build({
    absWorkingDir: runtime, alias, tsconfigRaw: {}, ...entry,
    bundle: true, write: false, minify: true, legalComments: 'inline', metafile: true, outdir: 'bundle',
    define: { 'process.env.NODE_ENV': '"production"' },
  })
}

// Initial rendering and HTML theme changes use the same diagram module.
export async function loadDiagram(page, needed, stage, theme, { runtime, require, mermaidPath }, html) {
  const renderer = await bundleScript(runtime, require, {
    entryPoints: [join(scripts, 'diagram/index.mjs')], globalName: 'mermaidFlow',
  })
  const zen = needed.some(({ source }) => /^\s*zenuml\b/im.test(source))
  if (zen) {
    // Chrome blocks the localStorage that ZenUML needs on about:blank.
    const blank = join(stage, 'render.html')
    writeFileSync(blank, '<!doctype html><meta charset="utf-8">')
    await page.goto(pathToFileURL(blank).href)
  }
  await page.addScriptTag({ path: mermaidPath })
  // Include the guide's engine and icons only in HTML.
  const sources = html ? [...needed, ...Object.values(guide).flat()] : needed
  const usesElk = ({ source }) => /^\s*flowchart-elk\b|\b(?:layout|defaultRenderer)["']?\s*:\s*["']?elk\b/im.test(source)
  const needsElk = sources.some(usesElk)
  const elk = needsElk ? await bundleScript(runtime, require, { stdin: { resolveDir: runtime, contents: `
    import layouts from '@mermaid-js/layout-elk'
    mermaid.registerLayoutLoaders(layouts)
  ` } }) : undefined
  if (elk && needed.some(usesElk)) await page.addScriptTag({ content: elk.outputFiles[0].text })
  await page.evaluate(config => mermaid.initialize(config), mermaidConfig(theme))
  const icons = iconPacks(sources, require)
  if (icons.length) await page.evaluate(packs => mermaid.registerIconPacks(packs), icons)
  if (zen) {
    await page.addScriptTag({ path: join(runtime, 'node_modules/@mermaid-js/mermaid-zenuml/dist/mermaid-zenuml.min.js') })
    await page.evaluate(() => mermaid.registerExternalDiagrams([globalThis['mermaid-zenuml']]))
  }
  await page.addScriptTag({ content: renderer.outputFiles[0].text })
  return { elk, icons }
}

export async function viewer(graphs, { elk, icons }, resolved, { runtime, require, mermaidPath }) {
  const bundle = await bundleScript(runtime, require, { entryPoints: [join(assets, 'viewer/app.jsx')] })
  const output = ext => bundle.outputFiles.find(f => f.path.endsWith(ext)).text
  const packages = new Set()
  for (const info of [bundle, elk].filter(Boolean).flatMap(build => Object.values(build.metafile.outputs))) {
    for (const [file, meta] of Object.entries(info.inputs)) {
      if (!meta.bytesInOutput || !file.startsWith('node_modules/')) continue
      let dir = dirname(join(runtime, file))
      while (dir !== runtime && !existsSync(join(dir, 'package.json'))) dir = dirname(dir)
      if (dir !== runtime) packages.add(dir)
    }
  }
  packages.add(join(runtime, 'node_modules/mermaid'))
  const notices = [...packages].map(dir => {
    const license = readdirSync(dir).find(f => /^licen[cs]e(\..+)?$/i.test(f))
    const pkg = JSON.parse(readFileSync(join(dir, 'package.json')))
    if (!license) throw Error(translate(graphs[0].lang)('라이선스 파일을 확인하세요. ', 'Missing license file in ') + dir)
    return pkg.name + ' ' + pkg.version + '\n' + readFileSync(join(dir, license), 'utf8')
  }).join('\n') + (icons.length ? '\n' + iconCredit : '')
  const data = JSON.stringify(graphs).replaceAll('<', '\\u003c')
  const template = readFileSync(join(assets, 'viewer/template.html'), 'utf8')
    .replace('LANG_ID', graphs[0].lang)
    .replace('THEME_ID', resolved.theme)
    .replace('GRID', resolved.grid === null ? '' : resolved.grid ? 'on' : 'off')
    .replace('/* STYLE */', () => output('.css'))
    .replace('/* VIEWER */', () => output('.js').replace(/<\/script/gi, '<\\/script'))
    .replace('<!-- DATA -->', () => data)

  return snapshot => {
    if (snapshot) return template.replace('<html lang=', '<html data-snapshot lang=')
    // C4 wraps at screen.availWidth. Use the initial render width only inside the Mermaid script.
    const width = graphs.find(g => g.diagramType === 'c4')?.c4ScreenWidth
    const mermaid = readFileSync(mermaidPath, 'utf8')
    // Compress the local engine separately from the source and open with the prerendered diagrams.
    const library = [
      width ? `"use strict"; { const screen = { availWidth: ${width} };\n${mermaid}\n}` : mermaid,
      elk?.outputFiles[0].text,
      icons.length && 'mermaid.registerIconPacks(' + JSON.stringify(icons) + ')',
    ].filter(Boolean).join('\n;\n')
    const packed = gzipSync(library, { level: 4 }).toString('base64')
    // The prebuilt Mermaid engine's dependencies are invisible to esbuild's metafile.
    const licenses = notices + '\n\n' + readFileSync(join(assets, 'mermaid-notices.txt'), 'utf8')
    return template.replace('<!-- MERMAID -->', '<script id="engine" type="application/gzip">' + packed + '</script>')
      .replace('</body>', () => '<script type="text/plain" id="licenses">' + licenses.replaceAll('<', '&lt;') + '</script></body>')
  }
}
