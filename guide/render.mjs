import { themes } from '../skills/pretty-mermaid/assets/themes/index.mjs'
import { offlineItems } from '../skills/pretty-mermaid/scripts/inputs.mjs'
import { render } from '../skills/pretty-mermaid/scripts/renderer.mjs'
import { contextOptions, dependencies, launchBrowser } from '../skills/pretty-mermaid/scripts/runtime.mjs'
import { readSamples } from './catalog.mjs'

// 사용자 설정과 마지막 생성 기록을 읽거나 갱신하지 않는다.
export async function renderGuide(stage) {
  const deps = dependencies()
  const samples = readSamples(deps.require('marked'))
  const resolved = { theme: 'explorer-dark', grid: null }
  const browser = await launchBrowser(deps)
  try {
    const inputs = await offlineItems(browser, samples, deps.mermaidPath, themes[resolved.theme])
    if (inputs.length !== samples.length) throw Error('외부 이미지를 사용하는 예제를 확인하세요.')
    const page = await browser.newPage(contextOptions)
    const results = await render(page, inputs, new Set(['index.html']), stage, { values: {}, resolved }, deps)
    if (results.length !== samples.length) throw Error('가이드에 누락된 그림이 있습니다.')
    return samples
  } finally {
    await browser.close()
  }
}
