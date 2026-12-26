import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { after, before, test } from 'node:test'
import { pathToFileURL } from 'node:url'
import { themes, zenSvg } from '../skills/pretty-mermaid/assets/themes/index.mjs'

const root = resolve(import.meta.dirname, '..')
const cli = join(root, 'skills/pretty-mermaid/scripts/render.mjs')
const directive = `%%{
  init: {
    "flowchart": { "curve": "linear" }
  }
}%%`
const longSequence = 'sequenceDiagram\n' + '  A->>B: message message message message message message message\n'.repeat(900)
let cwd

before(() => {
  mkdirSync(join(root, '.temp'), { recursive: true })
  cwd = mkdtempSync(join(root, '.temp', 'mermaid-test-'))
})
after(() => {
  if (cwd) rmSync(cwd, { recursive: true, force: true })
})

function render(out, inputs, args = [], status = 0) {
  const files = Object.entries(inputs).map(([id, source]) => {
    const file = id + '.mmd'
    writeFileSync(join(cwd, file), source)
    return file
  })
  const result = spawnSync(process.execPath, [cli, '--out', out, ...args, ...files], { cwd, encoding: 'utf8' })
  if (result.error) throw result.error
  assert.equal(result.status, status, result.stderr.slice(-800))
  return result.stdout + result.stderr
}

function graphs(out) {
  const html = readFileSync(join(cwd, out, 'index.html'), 'utf8')
  return JSON.parse(html.match(/<script id="graphs"[^>]*>(.*?)<\/script>/s)[1])
}

test('문법 오류를 전달할 때 파일과 그림 ID, 파서의 줄과 열을 보존한다', () => {
  const log = render('invalid', { sales: 'pie\n    "완료" : 1\n    ~~???' }, [], 1)
  assert.match(log, /sales\.mmd \[sales\].*line 3, column 5/)
})

test('기본 렌더링은 문서용 원문 옆에 PNG만 만들고 수정한 그림만 갱신한다', () => {
  const out = 'docs/diagrams'
  const dir = join(cwd, out)
  mkdirSync(dir, { recursive: true })
  const login = 'flowchart LR\n A[Sign in] --> B[Dashboard]'
  const logout = 'flowchart LR\n A[로그아웃] --> B[세션 종료]'
  render(out, { [out + '/login']: login, [out + '/logout']: logout })
  const files = ['login.mmd', 'login.png', 'logout.mmd', 'logout.png']
  assert.deepEqual(readdirSync(dir).sort(), files)
  const read = name => readFileSync(join(dir, name))
  assert.equal(read('login.mmd').toString(), login)
  assert.equal(read('logout.mmd').toString(), logout)
  const first = read('login.png')
  const other = read('logout.png')
  for (const image of [first, other]) assert.equal(image.toString('ascii', 1, 4), 'PNG')

  const updated = login + '\n A --> C[Retry]'
  render(out, { [out + '/login']: updated }, ['--replace'])
  assert.deepEqual(readdirSync(dir).sort(), files)
  assert.equal(read('login.mmd').toString(), updated)
  assert.notDeepEqual(read('login.png'), first)
  assert.deepEqual(read('logout.png'), other)
})

test('기존 캐시에도 Git 제외 규칙을 추가하고 사용자 규칙은 보존한다', () => {
  const ignore = join(cwd, '.temp/pretty-mermaid/.gitignore')
  rmSync(ignore, { force: true })
  render('cache', { sample: 'flowchart LR\n A --> B' }, ['--format', 'svg'])
  assert.equal(readFileSync(ignore, 'utf8'), '*\n')
  writeFileSync(ignore, '*\n!keep.txt\n')
  render('cache', { sample: 'flowchart LR\n A --> B' }, ['--format', 'svg', '--replace'])
  assert.equal(readFileSync(ignore, 'utf8'), '*\n!keep.txt\n')
})

test('--last가 혼합 방향의 원문을 보존하고, --direction은 여러 줄 설정 뒤에도 적용된다', () => {
  const inputs = { lr: 'flowchart LR\n A --> B', td: directive + '\nflowchart TD\n A --> B' }
  render('mixed', inputs, ['--format', 'html'])
  render('repeat', inputs, ['--last'])
  assert.deepEqual(graphs('repeat').map(g => g.source), Object.values(inputs))
  render('force', { td: inputs.td }, ['--last', '--direction', 'LR'])
  const [graph] = graphs('force')
  assert.equal(graph.source, inputs.td.replace('TD', 'LR'))
  assert.ok(graph.width > graph.height)
})

test('지원하지 않는 아이콘은 경고하고 라벨을 유지한다', () => {
  const log = render('icons', { icons: 'flowchart TD\n A["fal:fa-user 담당자"] --> B["fak:fa-user 사용자"]' }, ['--format', 'svg'])
  const svg = readFileSync(join(cwd, 'icons', 'icons.svg'), 'utf8')
  for (const code of ['fal:fa-user', 'fak:fa-user']) assert.ok(log.includes(code), code)
  for (const label of ['담당자', '사용자']) assert.ok(svg.includes(label), label)
})

test('5만 자를 넘는 시퀀스도 카드 보기에서 지원하면 모든 메시지를 표시한다', () => {
  render('cards', { long: longSequence }, ['--format', 'html'])
  const [graph] = graphs('cards')
  assert.equal(graph.type, 'sequence')
  assert.equal(graph.edges.length, 900)
})

// CLI가 이 테스트 폴더에 설치한 패키지를 재사용한다.
function runtimeDirectory() {
  const cache = join(cwd, '.temp/pretty-mermaid')
  const runtime = readdirSync(cache).find(name => name.startsWith(process.platform + '-' + process.arch + '-'))
  return join(cache, runtime)
}

async function offlinePage(t) {
  const { chromium } = createRequire(join(runtimeDirectory(), 'package.json'))('playwright-core')
  const browser = await chromium.launch(process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
  t.after(() => browser.close())
  const context = await browser.newContext({ offline: true })
  return context.newPage()
}

test('도움말과 테마 목록은 영어가 기본이며 --lang ko로 한국어를 선택한다', () => {
  for (const option of ['--help', '--list-themes']) {
    const run = (...args) => execFileSync(process.execPath, [cli, option, ...args], { cwd, encoding: 'utf8' })
    const english = run()
    assert.equal(english, run('--lang', 'en'))
    assert.doesNotMatch(english, /\p{Script=Hangul}/u)
    assert.match(run('--lang', 'ko'), /\p{Script=Hangul}/u)
  }
})

test('원문 언어로 시작하고 --lang으로 자동 라벨만 갱신하며 언어는 이전 설정에 저장하지 않는다', async t => {
  const inputs = { shop: 'C4Context\n Person(user, "Customer")\n System(shop, "Store")\n Rel(user, shop, "Orders")' }
  const out = 'language'
  const file = name => join(cwd, out, name)
  function check(lang, label) {
    const [graph] = graphs(out)
    assert.equal(graph.source, inputs.shop)
    assert.ok(graph.nodes[0].data.svg.includes('>' + label + '<'))
    assert.ok(readFileSync(file('shop.svg'), 'utf8').includes('>' + label + '<'))
    assert.ok(readFileSync(file('index.html'), 'utf8').includes('<html lang="' + lang + '"'))
  }
  render(out, inputs, ['--format', 'html,svg'])
  check('en', 'Person')
  const page = await offlinePage(t)
  await page.goto(pathToFileURL(file('index.html')).href)
  await page.getByRole('button', { name: 'Compare' }).waitFor()
  await page.getByRole('button', { name: '한국어' }).click()
  await page.getByRole('button', { name: 'Mermaid 비교' }).waitFor()
  await page.locator('.canvas[data-id="shop"] img').evaluate(img => img.decode())

  render(out, inputs, ['--last', '--lang', 'ko', '--replace'])
  check('ko', '사람')
  const last = JSON.parse(readFileSync(join(cwd, '.temp/pretty-mermaid/last.json'), 'utf8'))
  assert.equal(Object.hasOwn(last, 'lang'), false)
})

test('React 프로젝트에 설치해도 HTML과 PNG, SVG에 같은 흐름도가 표시된다', async t => {
  render('baseline', { sample: 'flowchart LR\n A[입력] --> B[출력]' })
  const installed = join(cwd, '.agents/skills/pretty-mermaid')
  cpSync(join(root, 'skills/pretty-mermaid'), installed, { recursive: true })
  // 버전이 같아도 뷰어와 React Flow가 서로 다른 React 사본을 쓰면 화면이 비게 된다.
  const modules = join(runtimeDirectory(), 'node_modules')
  for (const name of ['react', 'react-dom', 'scheduler']) {
    cpSync(join(modules, name), join(cwd, 'node_modules', name), { recursive: true })
  }
  execFileSync(process.execPath, [join(installed, 'scripts/render.mjs'),
    '--out', 'react-app', '--format', 'html,png,svg', 'sample.mmd'], { cwd })
  const out = join(cwd, 'react-app')
  assert.deepEqual(readdirSync(out).sort(), ['index.html', 'sample.png', 'sample.svg'])
  assert.match(readFileSync(join(out, 'sample.svg'), 'utf8'), /입력/)
  assert.equal(readFileSync(join(out, 'sample.png')).toString('ascii', 1, 4), 'PNG')
  const page = await offlinePage(t)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(pathToFileURL(join(out, 'index.html')).href)
  await page.waitForSelector('.canvas .card')
  assert.deepEqual(errors, [])
  assert.equal(await page.locator('.canvas .card').count(), 2)
  const licenses = await page.locator('#licenses').textContent()
  assert.match(licenses, /^scheduler \d/m)
  for (const owner of ['Khan Academy', 'iamkun', 'The Cytoscape Consortium']) assert.ok(licenses.includes(owner), owner)
  // Mermaid와 내장 파서가 실제로 묶은 버전은 설치된 의존성 버전과 다를 수 있다.
  const { version } = JSON.parse(readFileSync(join(modules, 'mermaid/package.json'), 'utf8'))
  assert.ok(licenses.includes('Third-party notices for mermaid@' + version + ' '))
  const map = readFileSync(join(modules, 'mermaid/dist/mermaid.min.js.map'), 'utf8')
  const bundled = new Set([...map.matchAll(/\.pnpm\/([^/]+)\//g)].map(m => m[1].split('_')[0].replace('+', '/')))
  assert.ok(bundled.size > 0)
  for (const name of bundled) assert.ok(licenses.includes('\n' + name + '\n'), name)
})

test('한글 파일명에서 만든 ID는 공유 주소의 인코딩과 자모 조합에 관계없이 같은 그림을 연다', async t => {
  const file = '배포 계획.ko.md'
  const block = '~~~mermaid\nflowchart TD\n A --> B\n~~~\n'
  writeFileSync(join(cwd, file), block + '\n' + block)
  execFileSync(process.execPath, [cli, '--out', 'links', '--format', 'html', file], { cwd })
  const [first, second] = ['배포-계획-ko-1', '배포-계획-ko-2']
  assert.deepEqual(graphs('links').map(g => g.id), [first, second])
  const page = await offlinePage(t)
  const url = pathToFileURL(join(cwd, 'links/index.html')).href
  const waitFor = id => page.waitForSelector(`.canvas[data-id="${id}"] .card`, { timeout: 5000 })
  await page.goto(url + '#' + encodeURIComponent(second.normalize('NFD')))
  await waitFor(second)
  await page.goto(url + '#%EA%')
  await waitFor(first)
  await page.goto(url + '#' + encodeURIComponent(second).toLowerCase())
  await waitFor(second)
})

test('오프라인 HTML에서 가이드와 입력 그림을 구분하고 같은 원문을 비교한다', async t => {
  const inputs = {
    guide: 'flowchart LR\n A["작업 | 접수"] --> B[검토]',
    승인: 'flowchart TD\n C[검토] --> D[승인]',
  }
  render('viewer', inputs, ['--format', 'html,png,svg'])
  assert.deepEqual(readdirSync(join(cwd, 'viewer')).sort(), ['guide.png', 'guide.svg', 'index.html', '승인.png', '승인.svg'])
  assert.deepEqual(graphs('viewer').map(g => g.id), Object.keys(inputs))
  const page = await offlinePage(t)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('request', r => { if (/^https?:/.test(r.url())) errors.push(r.url()) })
  await page.goto(pathToFileURL(join(cwd, 'viewer/index.html')).href + '#guide')
  await page.waitForSelector('.canvas[data-id="guide"] .card')
  assert.equal(await page.locator('select').count(), 0)
  assert.equal(await page.locator('#catalog nav a[data-number]').count(), 2)
  const compare = page.getByRole('button', { name: 'Mermaid 비교' })
  await compare.click()
  await page.locator('#original img').evaluate(img => img.decode())
  assert.equal(await page.locator('#guide-source pre').textContent(), inputs.guide)
  await page.locator('#catalog summary').click()
  assert.deepEqual(await page.locator('.guide-section').allTextContents(),
    ['선택 입력', '역할', '상태', '도형', '연결선', '텍스트', '배치'])
  await page.locator('.guide-section').first().click()
  await page.waitForSelector('.canvas[data-id="~guide"] .card')
  await page.locator('.show-colors').click()
  assert.ok(await page.locator('#guide-colors .marks svg').count() > 0)
  await page.keyboard.press('Escape')
  await page.locator('.guide-section').last().click()
  await page.locator('.guide-page').getByText('ELK 흐름도').click()
  await page.locator('.canvas img').evaluate(img => img.decode())
  await page.locator('#original img').evaluate(img => img.decode())
  assert.match(await page.locator('#guide-source pre').textContent(), /^flowchart-elk/)
  await page.locator('#catalog input').fill('승인')
  await page.locator('#catalog a[data-number="02"]').click()
  await page.waitForSelector('.canvas[data-id="승인"] .card')
  assert.equal(await compare.getAttribute('aria-pressed'), 'true')
  assert.equal(await page.locator('#guide-source pre').textContent(), inputs.승인)
  await compare.click()
  await page.waitForSelector('.react-flow__minimap')
  await page.getByRole('button', { name: 'English' }).click()
  await page.getByRole('button', { name: 'Compare' }).waitFor()
  assert.equal(await page.locator('html').getAttribute('lang'), 'en')
  assert.equal(await page.locator('.canvas[data-id="승인"] .card').count(), 2)
  await page.locator('#catalog input').fill('')
  await page.locator('#catalog summary').click()
  assert.equal(await page.locator('.guide-section').first().textContent(), 'Optional fields')
  assert.deepEqual(errors, [])
})

test('그룹 제목은 진입선 왼쪽에 있고 세 자리 번호도 배지에 맞는다', async t => {
  const out = 'layout'
  render(out, {
    group: 'flowchart TD\n A --> B\n subgraph app [서비스]\n B --> C\n B --> D\n end',
    sequence: 'sequenceDiagram\n autonumber 99\n A->>B: 요청\n B-->>A: 응답',
  }, ['--format', 'svg'])
  const page = await offlinePage(t)
  await page.goto(pathToFileURL(join(cwd, out, 'group.svg')).href)
  const title = await page.locator('.cluster-label').boundingBox()
  const edge = await page.locator('path.flowchart-link').first().boundingBox()
  assert.ok(title.x + title.width < edge.x)
  await page.goto(pathToFileURL(join(cwd, out, 'sequence.svg')).href)
  const numbers = await page.locator('.sequenceNumber').evaluateAll(labels => labels.map(label => {
    const badge = label.previousElementSibling.getBBox()
    const text = label.getBBox()
    const fits = badge.height > 0 && text.x >= badge.x && text.x + text.width <= badge.x + badge.width
    const centered = Math.abs(text.y + text.height / 2 - badge.y - badge.height / 2) <= 2
    const readable = parseFloat(getComputedStyle(label).fontSize) >= badge.height * .65
    return fits && centered && readable && label.textContent
  }))
  assert.deepEqual(numbers, ['99', '100'])
})

test('흐름도 이외의 유형도 역할 아이콘과 색이 있는 카드로 그리고 원문에서 지정한 색은 유지한다', () => {
  const inputs = {
    group: 'flowchart LR\n subgraph app [서비스]\n A["작업 | 접수 | 요청 기록"] --> B{승인}\n end',
    state: 'stateDiagram-v2\n [*] --> 초안\n 초안 --> 배포',
    class: 'classDiagram\n class Project {\n +String name\n }\n Project --> Release',
    er: 'erDiagram\n USER ||--o{ ORDER : 주문\n USER {\n int id PK\n }',
    c4: 'C4Context\n Person(user, "고객")\n System(shop, "상점")\n Rel(user, shop, "주문")',
    sequence: 'sequenceDiagram\n actor U as 사용자\n participant S as 서버\n loop 반복\n U->>S: 요청\n end',
  }
  const colored = `%%{init: {"themeVariables": {"mainBkg": "#ffcc00"}}}%%\n${inputs.group}`
  for (const theme of ['dark', 'linework-light']) {
    render('cards-' + theme, { ...inputs, colored }, ['--format', 'svg', '--theme', theme])
    const read = id => readFileSync(join(cwd, 'cards-' + theme, id + '.svg'), 'utf8')
    for (const id of Object.keys(inputs)) {
      const svg = read(id)
      assert.match(svg, /<i data-icon="\w+"><svg/, theme + ' ' + id)
      assert.match(svg, /--tone: ?(#|rgb)/, theme + ' ' + id)
    }
    assert.ok(!read('group').includes('작업 | 접수'))
    assert.ok(read('colored').includes('작업 | 접수 | 요청 기록'))
    assert.match(read('colored'), /#ffcc00/)
  }
})

test('여섯 테마에서 선택 입력과 도형, 기술명, 트리맵 수치를 보존한다', async t => {
  const labels = ['작업 | 검토 | 확인', '작업 | 검토', ' | 검토 | 확인', '검토', '작업 | | 확인', '작업 |', ' | | 확인', ' | | ']
  const nodes = labels.map((label, i) => `N${i}["${label}"]`).join(' --> ')
  render('fields', {
    cards: 'flowchart LR\n ' + nodes,
    group: 'flowchart-elk LR\n subgraph app[서비스]\n ' + nodes + ':::off --> D{통과}\n end',
    swim: 'swimlane-beta LR\n subgraph 개발\n A[접수] --> B["보안 | 인증 | 토큰 확인"]\n end',
    seq: 'sequenceDiagram\n autonumber\n participant A as 사용자\n participant B as 보안 | 인증 | 토큰 확인\n A->>B: 요청',
    system: 'C4Container\n Container(api, "서비스", "Node.js")\n ContainerDb(db, "저장소", "PostgreSQL")\n Rel(api, db, "조회")',
    tree: 'treemap-beta\n "전체"\n  "웹"\n   "검색": 22\n   "노트": 14\n   "설정": 8\n  "서버"\n   "처리": 25\n   "저장": 12\n  "운영": 19',
  }, ['--format', 'html'])
  const page = await offlinePage(t)
  await page.goto(pathToFileURL(join(cwd, 'fields/index.html')).href)
  for (const theme of Object.keys(themes)) {
    await page.locator(`#catalog button[data-id="${theme}"]`).click()
    for (const id of ['cards', 'group', 'swim', 'seq', 'system', 'tree']) {
      await page.evaluate(id => { location.hash = id }, id)
      const canvas = page.locator(`html[data-theme="${theme}"] .canvas[data-id="${id}"]`)
      const result = await canvas.locator(id === 'cards' ? '.card' : 'img').first().evaluate(el => {
        const svg = el.tagName === 'IMG'
        const root = svg ? document.createElement('div') : el.closest('.canvas')
        if (svg) {
          root.innerHTML = decodeURIComponent(el.src.slice(el.src.indexOf(',') + 1))
          document.body.append(root)
        }
        const off = root.querySelector('.node.off')
        const data = {
          cards: [...root.querySelectorAll('.card, .mf-card')].map(c => c.textContent.replace(/#N\d/g, '')),
          inactive: off && [getComputedStyle(off).opacity, getComputedStyle(off.querySelector('.label-container')).strokeDasharray],
          decision: root.querySelector('.mf-shape .mf-title')?.textContent,
          labels: [...root.querySelectorAll('text, .mf-title, .mf-note, .mf-id, .mf-tab, .mf-badge')]
            .filter(e => e.getBoundingClientRect().width && getComputedStyle(e).visibility === 'visible').map(e => e.textContent),
        }
        if (svg) root.remove()
        return data
      })
      if (id === 'cards' || id === 'group') {
        assert.deepEqual(result.cards.sort(), ['작업검토확인', '작업검토', '검토확인', '검토', '작업확인', '작업', '확인', 'N7'].sort(), theme + id)
        if (id === 'group') {
          assert.equal(result.decision, '통과')
          assert.equal(result.inactive[0], '1', theme)
          assert.notEqual(result.inactive[1], 'none', theme)
        }
      } else {
        const expected = id === 'system' ? ['Node.js', 'PostgreSQL'] : id === 'tree' ? ['설정', '8'] : ['보안', '인증', '토큰 확인']
        for (const label of expected) assert.ok(result.labels.includes(label), [theme, id, label, result.labels].join(' '))
      }
    }
  }
})

test('여섯 테마에서 긴 분기와 합류 문구의 배경이 겹치지 않는다', async t => {
  render('branches', {
    split: 'flowchart TD\n A["Decision | Access?"] -->|Allow when authorized| B["Result | Allow"]\n A -->|Deny when unauthorized| C["Issue | Deny"]',
    merge: 'flowchart BT\n A[가입] -->|새 계정 등록이 완료된 경우| C[로그인]\n B[복구] -->|기존 계정의 비밀번호를 변경한 경우| C',
  }, ['--format', 'html,svg'])
  const page = await offlinePage(t)
  const check = async (root, name) => {
    const labels = root.locator('.react-flow__edge-textbg')
    await labels.nth(1).waitFor()
    const boxes = await labels.evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect()).sort((a, b) => a.x - b.x))
    assert.equal(boxes.length, 2)
    assert.ok(boxes[0].right < boxes[1].left, name + ' ' + (boxes[1].left - boxes[0].right))
  }
  for (const id of ['split', 'merge']) {
    await page.goto(pathToFileURL(join(cwd, 'branches', id + '.svg')).href)
    await check(page, id)
  }
  await page.goto(pathToFileURL(join(cwd, 'branches/index.html')).href)
  for (const theme of Object.keys(themes)) {
    await page.locator(`#catalog button[data-id="${theme}"]`).click()
    for (const id of ['split', 'merge']) {
      await page.evaluate(id => { location.hash = id }, id)
      await check(page.locator(`html[data-theme="${theme}"] .canvas[data-id="${id}"]`), theme + ' ' + id)
    }
  }
})

test('긴 흐름도는 시작 노드를 읽을 수 있게 열고 전체 보기로 모든 노드를 표시한다', async t => {
  render('wide', { flow: 'flowchart LR\n A[작업] --> B[검토] --> C[승인] --> D[배포]' }, ['--format', 'html'])
  const page = await offlinePage(t)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(pathToFileURL(join(cwd, 'wide/index.html')).href)
  await page.locator('.canvas .card').first().waitFor()
  function visibleCards(ids) {
    const nodes = [...document.querySelectorAll('.canvas .react-flow__node')]
    const frame = nodes[0].closest('.canvas').getBoundingClientRect()
    return nodes.filter(node => {
      const box = node.getBoundingClientRect()
      return box.width > 0 && box.left >= frame.left && box.right <= frame.right &&
        box.top >= frame.top && box.bottom <= frame.bottom
    }).map(node => node.dataset.id).join() === ids
  }
  await page.waitForFunction(visibleCards, 'A')
  await page.getByRole('button', { name: '전체 보기', exact: true }).click()
  await page.waitForFunction(visibleCards, 'A,B,C,D')
})

test('탐색기에서 연결선은 탭 옆의 빈 공간을 지나 카드 본문까지 닿는다', async t => {
  render('folders', {
    event: 'eventmodeling\n tf 1 ui Client.Deploy\n tf 2 command Server.Release\n tf 3 event Server.Released\n tf 4 readmodel Client.History',
    context: 'C4Context\n Person(dev, "개발자")\n System(service, "플랫폼")\n Rel(dev, service, "요청")\n UpdateLayoutConfig($c4ShapeInRow="1", $c4BoundaryInRow="1")',
  }, ['--theme', 'explorer-light', '--format', 'svg'])
  const page = await offlinePage(t)
  for (const [file, line, body, start] of [
    ['event', '.em-relation', '.em-box:has-text("Released") .mf-panel', true],
    ['context', 'svg > g > line', '.c4-shape[id$="-service"] > rect.label-container', false],
  ]) {
    await page.goto(pathToFileURL(join(cwd, 'folders', file + '.svg')).href)
    // 화살촉과 테두리를 제외한 실제 선의 끝점을 비교한다.
    const y = await page.locator(line).last().evaluate((el, start) =>
      el.getPointAtLength(start ? 0 : el.getTotalLength()).matrixTransform(el.getScreenCTM()).y, start)
    const top = await page.locator(body).evaluate(el => el.getBoundingClientRect().top)
    assert.ok(Math.abs(y - top) < 1, file)
  }
})

test('긴 첫 커밋 이름은 브랜치 이름이나 분기선과 겹치지 않는다', async t => {
  render('git', {
    history: 'gitGraph\n commit id: "initialize-user-authentication"\n branch develop\n commit id: "feat-api"\n checkout main\n merge develop',
  }, ['--format', 'svg'])
  const page = await offlinePage(t)
  await page.goto(pathToFileURL(join(cwd, 'git/history.svg')).href)
  const commit = await page.locator('.commit-label-bkg').first().boundingBox()
  const branch = await page.locator('.branchLabelBkg').evaluateAll(nodes =>
    Math.max(...nodes.map(node => node.getBoundingClientRect().right)))
  const stem = await page.locator('.commit-arrows .arrow').first().evaluate(el =>
    el.getPointAtLength(20).matrixTransform(el.getScreenCTM()).x)
  assert.ok(branch < commit.x && commit.x + commit.width < stem)
})

test('XY 차트에서 음수와 양수 막대는 영점을 기준으로 반대 방향으로 뻗는다', async t => {
  const data = '\n x-axis [A,B,C]\n y-axis -10 --> 10\n bar [-8,0,6]'
  render('xy', { vertical: 'xychart-beta' + data, horizontal: 'xychart-beta horizontal' + data }, ['--format', 'svg'])
  const page = await offlinePage(t)
  for (const direction of ['vertical', 'horizontal']) {
    await page.goto(pathToFileURL(join(cwd, 'xy', direction + '.svg')).href)
    const [negative, zero, positive] = await page.evaluate(horizontal => {
      const axis = document.querySelector(horizontal ? '.top-axis' : '.left-axis')
      const tick = [...axis.querySelectorAll('.label text')].find(el => el.textContent === '0')
      const { e, f } = tick.transform.baseVal.getItem(0).matrix
      return [...document.querySelectorAll('.plot [class^="bar-plot-"] rect')].map(rect => {
        const { x, y, width, height } = rect.getBBox()
        return horizontal ? [x - e, x + width - e] : [f - y - height, f - y]
      })
    }, direction === 'horizontal')
    assert.ok(negative[0] < 0 && Math.abs(negative[1]) < .01, direction)
    assert.ok(zero.every(x => Math.abs(x) < .01), direction)
    assert.ok(Math.abs(positive[0]) < .01 && positive[1] > 0, direction)
  }
})

test('XY 차트에서 값 축의 범위를 생략해도 모든 막대가 보인다', async t => {
  const data = values => `\n x-axis [A,B,C]\n bar [${values}]`
  render('xy-auto', {
    'positive-vertical': 'xychart-beta' + data('62,80,95'),
    'positive-horizontal': 'xychart-beta horizontal' + data('62,80,95'),
    'negative-vertical': 'xychart-beta' + data('-20,-30,-45'),
    'negative-horizontal': 'xychart-beta horizontal' + data('-20,-30,-45'),
  }, ['--format', 'svg'])
  const page = await offlinePage(t)
  for (const name of ['positive-vertical', 'positive-horizontal', 'negative-vertical', 'negative-horizontal']) {
    await page.goto(pathToFileURL(join(cwd, 'xy-auto', name + '.svg')).href)
    const [small, middle, large] = await page.locator('.plot [class^="bar-plot-"] rect').evaluateAll((bars, length) =>
      bars.map(bar => Number(bar.getAttribute(length))), name.endsWith('horizontal') ? 'width' : 'height')
    assert.ok(small > 1 && small < middle && middle < large, name)
  }
})

test('여섯 테마에서 ER 기호와 간트의 작업 상태, 중요 표시를 구분한다', async t => {
  render('status', {
    er: 'erDiagram\n USER ||--o{ ORDER : 주문한다',
    gantt: `gantt
      dateFormat YYYY-MM-DD
      section 준비
      완료 :done, 2026-01-01, 2d
      진행 :active, 2026-01-02, 2d
      중요 :crit, 2026-01-03, 2d
      예정 :2026-01-04, 2d
      section 검토
      검토 예정 :2026-01-05, 2d
      section 배포
      배포 예정 :2026-01-06, 2d
      section 관찰
      관찰 예정 :2026-01-07, 2d
      중요 진행 :crit, active, 2026-01-08, 2d
      중요 완료 :crit, done, 2026-01-09, 2d`,
  }, ['--format', 'html'])
  const page = await offlinePage(t)
  const svg = await page.context().newPage()
  await page.goto(pathToFileURL(join(cwd, 'status/index.html')).href)
  async function inspect(id) {
    await page.evaluate(id => { location.hash = id }, id)
    const src = await page.locator(`.canvas[data-id="${id}"] img`).getAttribute('src')
    await svg.setContent(decodeURIComponent(src.slice(src.indexOf(',') + 1)))
  }
  for (const theme of Object.keys(themes)) {
    await page.locator(`#catalog button[data-id="${theme}"]`).click()
    await inspect('er')
    const clearance = await svg.evaluate(() => {
      const line = document.querySelector('path.relationshipLine')
      const marker = document.getElementById(line.getAttribute('marker-end').match(/#([^)]+)/)[1])
      const circle = marker.querySelector('circle')
      // SVG 표식은 연결선 두께를 단위로 사용한다.
      const length = marker.refX.baseVal.value - circle.cx.baseVal.value + circle.r.baseVal.value
      const top = line.getBoundingClientRect().bottom - length * parseFloat(getComputedStyle(line).strokeWidth)
      return top - document.querySelector('g.edgeLabel').getBoundingClientRect().bottom
    })
    assert.ok(clearance > 0, theme + ' ER ' + clearance)
    await inspect('gantt')
    const tasks = await svg.locator('rect.task').evaluateAll(tasks => tasks.map(task => {
      const { fill, stroke } = getComputedStyle(task)
      return { fill, stroke }
    }))
    const [done, active, crit, planned] = tasks
    assert.equal(new Set([done.fill, active.fill, crit.fill, planned.fill]).size, 4, theme)
    assert.deepEqual(tasks.slice(4), [
      planned, planned, planned,
      { fill: active.fill, stroke: crit.stroke },
      { fill: done.fill, stroke: crit.stroke },
    ], theme)
  }
})

test('모든 테마에서 ZenUML 분기 글자와 배경의 명암비가 4.5 이상이다', async t => {
  render('zen', {
    attempt: 'zenuml\ntry {\n A->B: go\n} catch {\n B->A: fail\n} finally {\n A->B: end\n}',
    branch: 'zenuml\nif (ok) {\n A->B: go\n} else {\n B->A: fail\n}',
  }, ['--format', 'html'])
  const page = await offlinePage(t)
  const input = graphs('zen').map(g => g.nodes[0].data.svg)
  for (const [id, theme] of Object.entries(themes)) {
    const checked = []
    for (const svg of input) {
      await page.setContent(zenSvg(svg, theme))
      const labels = await page.evaluate(bg => {
        const root = document.querySelector('svg')
        root.style.backgroundColor = bg
        function luminance(rgb) {
          const [r, g, b] = rgb.match(/\d+/g).map(n => n / 255)
            .map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)
          return .2126 * r + .7152 * g + .0722 * b
        }
        return [...root.querySelectorAll('.fragment-section-label')].filter(el => el.textContent).map(el => {
          const box = el.previousElementSibling
          const a = luminance(getComputedStyle(el).fill)
          const b = luminance(box?.matches('rect') ? getComputedStyle(box).fill : getComputedStyle(root).backgroundColor)
          return [el.textContent, (Math.max(a, b) + .05) / (Math.min(a, b) + .05)]
        })
      }, theme.bg)
      for (const [label, ratio] of labels) {
        assert.ok(ratio >= 4.5, id + ' ' + label + ' ' + ratio)
        checked.push(label)
      }
    }
    assert.deepEqual(checked, ['catch', 'finally', '[else]'])
  }
})

test('외부 이미지와 길이 초과 그림만 제외하고 정상 그림과 긴 주석은 보존한다', () => {
  const url = 'https://demo:fake-password@example.invalid/logo.png?signature=fake-signature'
  const image = path => 'flowchart TD\n A@{ img: "' + path + '", label: "Logo", w: 60, h: 60 } --> B'
  const inputs = {
    local: image('./logo.png'),
    file: image('file:///logo.png'),
    remote: directive + '\n' + image(url),
    inline: `flowchart TD\n A["<img src='${url}' /> Logo"] --> B`,
    long: longSequence,
    valid: 'flowchart LR\n %% ' + 'x'.repeat(50100) + '\n A --> B',
  }
  const out = 'partial'
  const log = render(out, inputs, ['--native', '--format', 'html,svg'], 1)
  for (const id of ['local', 'file', 'remote', 'inline', 'long']) assert.ok(log.includes('[' + id + ']'), id)
  assert.doesNotMatch(log, /fake-password|fake-signature/)
  assert.deepEqual(readdirSync(join(cwd, out)).sort(), ['index.html', 'valid.svg'])
  assert.deepEqual(graphs(out).map(g => g.id), ['valid'])
  const svg = readFileSync(join(cwd, out, 'valid.svg'), 'utf8')
  assert.ok(!svg.includes('Maximum text size in diagram exceeded'))
})
