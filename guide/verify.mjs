import assert from 'node:assert/strict'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { themes } from '../skills/pretty-mermaid/assets/themes/index.mjs'
import { guide } from '../skills/pretty-mermaid/assets/viewer/guide-data.mjs'
import { dependencies, launchBrowser } from '../skills/pretty-mermaid/scripts/runtime.mjs'

// 실제 결과물을 오프라인으로 열어 미리 만든 그림과 테마 전환 후 다시 그린 그림을 모두 확인한다.
export async function verifyGuide(directory, samples) {
  const browser = await launchBrowser(dependencies())
  try {
    await Promise.all(Object.keys(guide).map(lang => verify(browser, directory, samples, lang)))
  } finally {
    await browser.close()
  }
}

async function verify(browser, directory, samples, lang) {
  const examples = samples.filter(sample => sample.lang === lang)
  const pages = [...examples, ...guide[lang].map((g, i) => ({ ...g, id: i ? 'guide-' + i : 'guide' }))]
  const locale = lang === 'en' ? 'ko-KR' : 'en-US'
  const page = await browser.newPage({ offline: true, locale, viewport: { width: 1440, height: 940 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('request', request => { if (/^https?:/.test(request.url())) errors.push(request.url()) })
  page.setDefaultTimeout(10000)
  const url = pathToFileURL(join(directory, 'index.html'))
  if (lang === 'ko') url.searchParams.set('lang', 'ko')
  await page.goto(url.href)
  await page.waitForSelector(`html[lang="${lang}"] #catalog nav a[aria-current]`)
  // Mermaid 기본 보기는 테마와 무관하므로 첫 테마에서만 예제와 함께 검증한다.
  for (const [index, theme] of Object.keys(themes).entries()) {
    await page.locator(`#catalog button[data-id="${theme}"]`).click()
    if (index === 0) await page.locator('.compare-toggle').click()
    for (const { id, source } of pages) {
      try {
        await page.evaluate(hash => { location.hash = hash }, id)
        await page.waitForFunction(({ lang, theme, id }) => {
          const canvas = document.querySelector(`html[lang="${lang}"][data-theme="${theme}"] .canvas[data-id="${id}"]`)
          if (!canvas?.querySelector('.react-flow__node')) return false
          const image = canvas.querySelector('img')
          return image ? image.naturalWidth > 0 : canvas.querySelector('.card')?.getBoundingClientRect().width > 0
        }, { lang, theme, id })
        if (index === 0) {
          await page.waitForFunction(({ id, source }) => {
            if (document.querySelector('#guide-source pre')?.textContent !== source) return false
            return document.querySelector('#original img')?.naturalWidth > 0 ||
              (id === 'statelegacy' && document.querySelector('#original')?.textContent.includes('stateDiagram-v2'))
          }, { id, source })
        }
        // 테마를 바꾸면 그림을 다시 그리므로 자동 라벨도 테마마다 확인한다.
        if (lang === 'en') {
          const korean = await page.locator('#workspace').evaluate(root => [root.outerHTML,
            ...Array.from(root.querySelectorAll('img'), img => decodeURIComponent(img.src))].join('\n').match(/[가-힣].{0,30}/)?.[0])
          if (korean) throw Error('영어 화면에 한글이 남아 있습니다. ' + korean)
        }
      } catch (error) {
        throw Error(`그림을 확인하세요. ${lang} ${theme} #${id} — ${error.message}`)
      }
    }
    if (index === 0) {
      await page.evaluate(hash => { location.hash = hash }, examples[0].id)
      await page.locator('.compare-toggle').click()
    }
    console.log(`${lang} ${theme} 그림 ${pages.length}개 확인`)
  }
  const other = lang === 'en' ? 'ko' : 'en'
  const previous = pages.at(-1).id
  const first = examples[0].id
  await page.locator('#catalog a[data-number="01"]').click()
  await page.waitForSelector(`.canvas[data-id="${first}"]`)
  await page.locator(`.langs button[lang="${other}"]`).click()
  await page.waitForSelector(`html[lang="${other}"] .canvas[data-id="${first}"]`)
  assert.equal(new URL(page.url()).searchParams.get('lang'), other)
  assert.equal(new URL(page.url()).hash, '#' + first)
  await page.goBack()
  await page.waitForSelector(`html[lang="${lang}"] .canvas[data-id="${previous}"]`)
  await page.goForward()
  await page.waitForSelector(`html[lang="${other}"] .canvas[data-id="${first}"]`)
  if (errors.length) throw Error(errors.join('\n'))
}
