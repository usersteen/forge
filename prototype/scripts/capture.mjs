// Screenshot capture harness — drives the real UI through the full demo path
// with selector waits (no timed sleeps for state transitions) and captures the
// 13 canonical moments into docs/img/. Uses the system Edge via
// playwright-core (no browser download).
//
//   npm run dev            # in another shell (port 5199)
//   node scripts/capture.mjs png    # 1440x900 @2x → docs/img/*.png
//   node scripts/capture.mjs jpeg   # 1440x900 @1x q70 → docs/img/*.jpg
import { chromium } from 'playwright-core'
import { mkdirSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const MODE = process.argv[2] === 'jpeg' ? 'jpeg' : 'png'
// per-shot quality: dense text-heavy screens get a lower q to stay ~≤120KB
const JPEG_Q = { default: 70, '09-checkpoint': 52, '12-loom-picker': 52, '13-inspector': 40 }
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = join(ROOT, 'docs', 'img')
mkdirSync(OUT, { recursive: true })

const EDGE_PATHS = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
]
const edge = EDGE_PATHS.find((p) => existsSync(p))
if (!edge) throw new Error('Edge not found at either standard path')

const T = { timeout: 90_000 }

async function shot(page, name) {
  const file = join(OUT, `${name}.${MODE === 'jpeg' ? 'jpg' : 'png'}`)
  await page.screenshot({
    path: file,
    type: MODE,
    ...(MODE === 'jpeg' ? { quality: JPEG_Q[name] ?? JPEG_Q.default } : {}),
  })
  console.log('captured', file)
}

const speed = (page, x) =>
  page.evaluate((v) => window.__store.getState().patchSession({ speed: v }), x)

const browser = await chromium.launch({ executablePath: edge, headless: true })
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: MODE === 'png' ? 2 : 1,
  colorScheme: 'dark',
})
const page = await ctx.newPage()
page.setDefaultTimeout(T.timeout)

await page.goto('http://localhost:5199/?demo=capture')

// ---- 01 · boot slot ----
await page.waitForSelector('.boot-card')
await shot(page, '01-boot-slot')

// ---- 02 · corrupted save ----
await page.getByRole('button', { name: /Load save/ }).click()
await page.waitForSelector('.boot-banner')
await shot(page, '02-boot-corrupted')

// ---- 03 · repaired ----
await page.getByRole('button', { name: /Repair now/ }).click()
await page.waitForSelector('.chip.ok:has-text("repaired")')
await shot(page, '03-boot-repaired')

// ---- 04 · hearth ----
await page.getByRole('button', { name: 'Continue' }).click()
await page.waitForSelector('.hearth')
await page.waitForSelector('.trust-row')
await shot(page, '04-hearth')

// let the boot-repair toast expire so quest shots are clean
await page.waitForSelector('.toast', { state: 'detached' })

// ---- quest session ----
await page.locator('.quest.running').click()
await page.getByRole('button', { name: 'Resume sweep' }).click()

// ---- 06 · permission card (captured before 05's moment, by design) ----
await page.waitForSelector('.perm-card')
await shot(page, '06-quest-permission')
await page.getByRole('button', { name: 'Allow once' }).click()

// ---- 05 · streaming with sources landing (+ the 5/5 trust unlock card) ----
await page.waitForSelector('.turn.event:has-text("source records filed")')
await shot(page, '05-quest-streaming')

// trust unlock appeared at 5/5 — grant it to keep the canonical path
await page.waitForSelector('.unlock-card')
await page.getByRole('button', { name: /Grant/ }).click()

// ---- 07 · memory overflow → consolidation ----
await page.waitForSelector('.turn.memory:has-text("consolidated")')
await shot(page, '07-quest-overflow')
await speed(page, 4)

// ---- 08 · claim review, c3 mid-challenge ----
await page.waitForSelector('.claims-panel')
const c3 = page.locator('.claim', { hasText: 'Vibe Kanban' })
await c3.getByRole('button', { name: 'Challenge' }).click()
await page
  .locator('.claim-challenge input')
  .fill('cite the repo banner — press alone will not carry a date.')
await shot(page, '08-claim-review')

// send the challenge, wait for the revision to come back
await page.getByRole('button', { name: 'Send challenge' }).click()
await page.waitForSelector('.claim .chip.ok:has-text("revised")')

// confirm every claim
while (await page.locator('.claim-actions .btn.primary').count()) {
  await page.locator('.claim-actions .btn.primary').first().click()
}

// ---- 09 · finalize → checkpoint (manifest rewrite in the inspector) ----
await page.getByRole('button', { name: /Finalize quest/ }).click()
await page.waitForSelector('.toast:has-text("Checkpoint")')
await page.locator('.chrome-tab', { hasText: 'Save Inspector' }).click()
await page.waitForSelector('.inspector')
await shot(page, '09-checkpoint')

// ---- 10 · loom with 4 mounted panels ----
// approve everything queued (staged skill, then the proposed panel)
await page.waitForSelector('.chrome-review')
while (await page.locator('.chrome-review').count()) {
  await page.locator('.chrome-review').click()
  await page.waitForSelector('.review-modal')
  await page.locator('.modal-actions .btn.primary').click()
  await page.waitForSelector('.review-modal', { state: 'detached' })
}
await page.locator('.chrome-tab', { hasText: 'Loom' }).click()
await page.waitForSelector('.loom-panel:nth-child(4)')
await page.waitForTimeout(1500) // let sandboxed iframes render their queries
await shot(page, '10-loom')

// ---- 11 · a proposal as a code diff ----
await page
  .locator('.loom-composer-row input')
  .fill('show me the pulse of the ledger — what kinds of things happened lately')
await page.getByRole('button', { name: 'Ask hermes' }).click()
await page.waitForSelector('.loom-pending')
await page.locator('.loom-pending .btn').click()
await page.waitForSelector('.review-modal .diff-line.add')
await shot(page, '11-loom-diff')
await page.locator('.modal-actions .btn.primary').click()
await page.waitForSelector('.review-modal', { state: 'detached' })

// ---- 12 · element picker + revision composer ----
const radar = page.locator('.loom-panel', { hasText: 'Source freshness radar' })
await radar.getByRole('button', { name: 'revise' }).click()
await radar.frameLocator('iframe').locator('.row').first().click()
await page.waitForSelector('.loom-pickbar')
await page
  .locator('.loom-pickbar input')
  .fill('stale should mean 14 days, and sort stalest first')
await shot(page, '12-loom-picker')
// complete the loop so the run ends in a consistent state
await page.getByRole('button', { name: 'Send to hermes' }).click()
await page.waitForSelector('.loom-pending')
await page.locator('.loom-pending .btn').click()
await page.waitForSelector('.review-modal')
await page.locator('.modal-actions .btn.primary').click()
await page.waitForSelector('.review-modal', { state: 'detached' })

// ---- 13 · save inspector, provenance + mutation log ----
await page.locator('.chrome-tab', { hasText: 'Save Inspector' }).click()
await page.waitForSelector('.inspector')
await page.locator('.insp-file', { hasText: 'memories/MEMORY.md' }).click()
await page.waitForSelector('.insp-view-head .chip:has-text("documented hermes")')
await shot(page, '13-inspector')

await browser.close()
console.log(`done (${MODE})`)
