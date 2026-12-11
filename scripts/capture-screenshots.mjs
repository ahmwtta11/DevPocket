import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { _electron as electron } from 'playwright'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outputDir = join(root, 'docs', 'screenshots')
const userDataDir = await mkdtemp(join(tmpdir(), 'devpocket-shots-'))

await mkdir(outputDir, { recursive: true })

const app = await electron.launch({
  args: ['.'],
  cwd: root,
  env: {
    ...process.env,
    DEVPOCKET_USER_DATA: userDataDir
  }
})

try {
  const page = await app.firstWindow()
  await page.waitForLoadState('domcontentloaded')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.evaluate(() => {
    localStorage.setItem(
      'devpocket-preferences',
      JSON.stringify({
        state: {
          theme: 'dark',
          language: 'en',
          favorites: ['json', 'color'],
          recent: [
            { id: 'json', at: Date.now() },
            { id: 'regex', at: Date.now() - 60_000 }
          ],
          useCounts: { json: 14, regex: 9, color: 7, uuid: 5 },
          recentColors: ['#8B7CFF', '#45D6B5', '#5AA7FF', '#F0B55A'],
          favoriteColors: ['#8B7CFF', '#45D6B5', '#5AA7FF'],
          firstLaunchDone: false
        },
        version: 1
      })
    )
  })
  await page.reload()
  await page.waitForLoadState('domcontentloaded')
  await page.waitForTimeout(500)

  const shot = async (name) => {
    await page.waitForTimeout(250)
    await page.screenshot({
      path: join(outputDir, `${name}.png`),
      animations: 'disabled'
    })
    console.log(`captured docs/screenshots/${name}.png`)
  }

  const go = async (hash) => {
    await page.evaluate((nextHash) => {
      globalThis.location.hash = nextHash
    }, `#${hash}`)
    await page.waitForTimeout(350)
  }

  await shot('welcome')

  await page.getByRole('button', { name: 'Start exploring' }).click()
  await page.waitForTimeout(350)
  await shot('dashboard-dark')

  await go('/tools')
  await shot('all-tools')

  await go('/tools/json')
  await page.getByRole('button', { name: 'Load sample' }).click()
  await page.waitForTimeout(400)
  await shot('json-studio')

  await go('/tools/base64')
  await page.getByLabel('Plain text').fill('DevPocket — local-first developer toolkit 🚀')
  await page.waitForTimeout(300)
  await shot('base64-toolkit')

  await go('/tools/uuid')
  await page.getByRole('button', { name: 'Generate UUIDs' }).click()
  await shot('uuid-generator')

  await go('/tools/hash')
  await page.getByRole('button', { name: 'Example' }).click()
  await page.getByRole('button', { name: 'Generate hash' }).click()
  await page.waitForTimeout(350)
  await shot('hash-generator')

  await go('/tools/diff')
  await page.getByRole('button', { name: 'Example' }).click()
  await page.getByRole('button', { name: 'Compare texts' }).click()
  await page.waitForTimeout(350)
  await shot('text-diff')

  await go('/tools/regex')
  await page.waitForTimeout(600)
  await shot('regex-tester')

  await go('/tools/color')
  await shot('color-converter')

  await go('/tools/timestamp')
  await shot('timestamp-converter')

  await go('/tools/qr')
  await page.getByLabel('Text or URL').fill('https://devpocket.app')
  await page.waitForTimeout(700)
  await shot('qr-generator')

  await page.getByRole('heading', { level: 1, name: 'QR Code Generator' }).click()
  await page.keyboard.press('Control+K')
  await page
    .getByRole('combobox', { name: 'Search tools, pages, actions…' })
    .fill('json')
  await page.waitForTimeout(300)
  await shot('command-palette')
  await page.keyboard.press('Escape')

  await go('/')
  await page.getByLabel('Choose theme').selectOption('light')
  await page.waitForTimeout(350)
  await shot('dashboard-light')

  await go('/settings')
  await page.waitForTimeout(350)
  await shot('settings-light')
} finally {
  await app.close()
  await rm(userDataDir, { recursive: true, force: true })
}
