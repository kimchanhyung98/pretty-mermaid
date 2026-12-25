import { copyFileSync, cpSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderGuide } from './render.mjs'
import { screenshots } from './screenshots.mjs'
import { verifyGuide } from './verify.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const site = join(root, '_site')
mkdirSync(join(root, '.temp'), { recursive: true })
const stage = mkdtempSync(join(root, '.temp', 'guide-'))
try {
  const samples = await renderGuide(stage)
  await verifyGuide(stage, samples)
  await screenshots(stage)
  // 렌더러의 임시 파일과 캐시는 공개하지 않는다.
  mkdirSync(site, { recursive: true })
  copyFileSync(join(stage, 'index.html'), join(site, 'index.html'))
  cpSync(join(stage, 'images'), join(site, 'images'), { recursive: true })
  console.log('가이드 생성 완료', join(site, 'index.html'))
} finally {
  rmSync(stage, { recursive: true, force: true })
}
