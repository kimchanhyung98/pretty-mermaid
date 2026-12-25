import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { contextOptions, dependencies, launchBrowser } from '../skills/pretty-mermaid/scripts/runtime.mjs'
import { themes } from '../skills/pretty-mermaid/assets/themes/index.mjs'

const diagrams = [
  ['flowchart', 'linework-light', 'services'],
  ['sequence', 'dark', 'deploy'],
  ['architecture', 'explorer-dark', 'architecture'],
]

// 별도 카드 템플릿을 만들지 않고 실제 화면의 첫 노드와 테마 색상을 모은다.
async function themeSheet(page) {
  await page.addStyleTag({ content: `
    #swatches { display:grid; grid-template-rows:repeat(2,214px); grid-auto-columns:300px;
      grid-auto-flow:column dense; width:max-content; position:fixed; top:0; left:0; z-index:50; pointer-events:none }
    #swatches section { display:grid; grid-template-rows:auto 1fr; justify-items:center; align-items:center;
      padding:23px 0 8px; background:var(--bg); color:var(--fg) }
    #swatches code { width:234px; font:600 15px ui-monospace,monospace }
    #swatches code::after { content:''; float:right; width:10px; height:10px; margin-top:4px; border-radius:50%;
      background:var(--error); box-shadow:-16px 0 var(--warning),-32px 0 var(--result),-48px 0 var(--accent) }
  ` })
  await page.evaluate(() => {
    const sheet = document.createElement('div')
    sheet.id = 'swatches'
    document.body.append(sheet)
  })
  for (const [id, theme] of Object.entries(themes)) {
    await page.locator(`#catalog button[data-id="${id}"]`).click()
    const card = page.locator(`html[data-theme="${id}"] .canvas .card`).first()
    await card.evaluate((node, { name, mode }) => {
      const tile = document.createElement('section')
      tile.className = node.closest('.canvas').className
      tile.classList.remove('canvas')
      tile.style.cssText = document.documentElement.style.cssText
      tile.style.gridRow = mode === 'dark' ? '1' : '2'
      const label = document.createElement('code')
      label.textContent = name
      tile.append(label, node.cloneNode(true))
      document.querySelector('#swatches').append(tile)
    }, { name: id, mode: theme.mode })
  }
  return page.locator('#swatches')
}

async function captureLanguage(browser, directory, lang) {
  // 영어판은 기존 README와 외부 링크에서 사용한 이미지 주소를 유지한다.
  const images = lang === 'ko' ? join(directory, 'images', 'ko') : join(directory, 'images')
  await mkdir(images, { recursive: true })
  const output = name => ({ path: join(images, name + '.webp'), type: 'webp', quality: 94 })
  const page = await browser.newPage({ ...contextOptions, viewport: { width: 1260, height: 590 } })
  try {
    const url = pathToFileURL(join(directory, 'index.html')).href
    async function open(theme, id) {
      await page.goto(`${url}?lang=${lang}&theme=${theme}#${id}`)
      const nodes = page.locator(`.canvas[data-id="${id}"] .react-flow__node`)
      await nodes.first().waitFor()
      await page.evaluate(async () => {
        await document.fonts.ready
        await Promise.all(Array.from(document.images, img => img.decode()))
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      })
      return nodes
    }

    await open('dark', 'rollout')
    await page.screenshot(output('preview'))
    const sheet = await themeSheet(page)
    await sheet.screenshot(output('themes'))

    // 줌 도구와 미니맵을 제외하고 실제 노드 범위에 여백을 더한다.
    await page.setViewportSize({ width: 1360, height: 1260 })
    for (const [name, theme, id] of diagrams) {
      const nodes = await open(theme, id)
      const clip = await nodes.evaluateAll(elements => {
        const boxes = elements.map(el => el.getBoundingClientRect())
        const x = Math.floor(Math.min(...boxes.map(b => b.left))) - 20
        const y = Math.floor(Math.min(...boxes.map(b => b.top))) - 20
        const width = Math.ceil(Math.max(...boxes.map(b => b.right))) + 20 - x
        const height = Math.ceil(Math.max(...boxes.map(b => b.bottom))) + 20 - y
        const canvas = elements[0].closest('.canvas').getBoundingClientRect()
        if (x < canvas.left || y < canvas.top || x + width > canvas.right || y + height > canvas.bottom) {
          throw Error(`그림이 캡처 영역을 벗어납니다. ${location.hash}`)
        }
        return { x, y, width, height }
      })
      await page.screenshot({ ...output(name), clip })
    }
  } finally {
    await page.close()
  }
}

export async function screenshots(directory) {
  const browser = await launchBrowser(dependencies())
  try {
    await Promise.all(['en', 'ko'].map(lang => captureLanguage(browser, directory, lang)))
  } finally {
    await browser.close()
  }
}
