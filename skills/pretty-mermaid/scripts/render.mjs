import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { translate } from '../assets/lang.mjs'
import { themes } from '../assets/themes/index.mjs'
import { command, remember } from './settings.mjs'
import { cache, contextOptions, dependencies, launchBrowser, plan, publish } from './runtime.mjs'
import { offlineItems, readInputs } from './inputs.mjs'
import { render } from './renderer.mjs'

async function run() {
  const options = command()
  const deps = dependencies()
  const inputs = readInputs(options, deps.require('marked'))
  const noDiagrams = translate(inputs[0].lang)('오프라인으로 생성할 수 있는 그림이 없습니다.',
    'No diagrams can be rendered offline.')
  const browser = await launchBrowser(deps)
  try {
    let items = await offlineItems(browser, inputs, deps.mermaidPath, themes[options.resolved.theme])
    if (!items.length) throw Error(noDiagrams)
    let result = plan(items, browser.version(), options)
    if (result.outputs.size) {
      const stage = mkdtempSync(join(cache, 'render-'))
      try {
        const page = await browser.newPage(contextOptions)
        const rendered = await render(page, items, result.outputs, stage, options, deps)
        if (!rendered.length) throw Error(noDiagrams)
        items = rendered
        result = await publish(items, browser.version(), options, stage, result.outputs)
      } finally {
        rmSync(stage, { recursive: true })
      }
    }
    console.log(result.names.join('\n'))
    if (items.length === inputs.length) remember(options.resolved, items)
    else process.exitCode = 1
  } finally {
    await browser.close()
  }
}

run().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
