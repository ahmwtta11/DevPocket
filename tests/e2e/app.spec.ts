import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  _electron as electron,
  expect,
  test,
  type ElectronApplication,
  type Page
} from '@playwright/test'

let app: ElectronApplication
let page: Page
let userDataDir: string

test.beforeEach(async () => {
  userDataDir = await mkdtemp(join(tmpdir(), 'devpocket-e2e-'))
  app = await electron.launch({
    args: ['.'],
    cwd: process.cwd(),
    env: {
      ...process.env,
      DEVPOCKET_USER_DATA: userDataDir
    } as Record<string, string>
  })
  page = await app.firstWindow()
  await page.waitForLoadState('domcontentloaded')
  await expect(page.locator('#root')).toBeVisible()

  const actualUserData = await app.evaluate(({ app: electronApp }) =>
    electronApp.getPath('userData')
  )
  expect(actualUserData).toBe(userDataDir)

  // Seed a deterministic English first-launch state; the host OS locale is Turkish.
  await page.evaluate(() => {
    localStorage.setItem(
      'devpocket-preferences',
      JSON.stringify({
        state: {
          theme: 'dark',
          language: 'en',
          favorites: [],
          recent: [],
          useCounts: {},
          recentColors: [],
          favoriteColors: [],
          firstLaunchDone: false
        },
        version: 1
      })
    )
  })
  await page.reload()
  await page.waitForLoadState('domcontentloaded')
  await expect(page.locator('#root')).toBeVisible()
})

test.afterEach(async () => {
  await app.close()
  await rm(userDataDir, { recursive: true, force: true })
})

async function dismissWelcome(): Promise<void> {
  const start = page.getByRole('button', { name: 'Start exploring' })
  await expect(start).toBeVisible()
  await start.click()
  await expect(start).toBeHidden()
}

async function goTo(path: string): Promise<void> {
  await page.evaluate((nextPath) => {
    window.location.hash = `#${nextPath}`
  }, path)
}

test('opens the welcome experience and reaches the dashboard', async () => {
  await expect(
    page.getByRole('heading', { name: 'Your dev toolkit, in your pocket.' })
  ).toBeVisible()
  await expect(page.getByText('WELCOME TO DEVPOCKET')).toBeVisible()

  await dismissWelcome()

  await expect(
    page.getByRole('heading', { name: /Your entire dev toolkit/ })
  ).toBeVisible()
  await expect(page.getByText('101', { exact: true }).first()).toBeVisible()
  await expect(page.getByRole('link', { name: 'JSON Studio' }).first()).toBeVisible()
  await expect(page.getByText('Local-first. Private by default.')).toBeVisible()
})

test('formats, minifies and explores JSON locally', async () => {
  await dismissWelcome()
  await goTo('/tools/json')

  await expect(page.getByRole('heading', { level: 1, name: 'JSON Studio' })).toBeVisible()

  const input = page.getByLabel('JSON input')
  await input.fill('{"name":"DevPocket","count":9,"tags":["local","private"]}')

  await expect(page.getByText('Valid JSON')).toBeVisible()

  const formatted = page
    .locator('section')
    .filter({ has: page.getByRole('heading', { name: 'Formatted' }) })
    .locator('pre')
  await expect(formatted).toContainText('"name": "DevPocket"')
  await expect(formatted).toContainText('"local"')

  await page.getByRole('tab', { name: 'Minify' }).click()
  const minified = page
    .locator('section')
    .filter({ has: page.getByRole('heading', { name: 'Minified' }) })
    .locator('pre')
  await expect(minified).toContainText('{"name":"DevPocket","count":9')

  await page.getByRole('tab', { name: 'Tree' }).click()
  await expect(page.getByText('name', { exact: true }).first()).toBeVisible()
  await expect(page.getByText('local', { exact: false }).first()).toBeVisible()

  await page.getByLabel('JSON input').fill('{"broken": }')
  await expect(page.getByText('Invalid JSON')).toBeVisible()
  await expect(page.getByText('Could not parse JSON')).toBeVisible()
})

test('navigates with the command palette and keyboard shortcuts', async () => {
  await dismissWelcome()

  await page.keyboard.press('Control+K')
  const search = page.getByRole('combobox', { name: 'Search tools, pages, actions…' })
  await expect(search).toBeVisible()
  await expect(page.getByRole('dialog', { name: 'Search DevPocket' })).toBeVisible()

  await search.fill('uuid')
  await expect(page.getByRole('option', { name: /UUID Generator/ })).toBeVisible()
  await page.keyboard.press('Enter')

  await expect(page.getByRole('heading', { level: 1, name: 'UUID Generator' })).toBeVisible()

  const uuidValue = page.locator('ol li').first().locator('span.font-mono').last()
  await expect(uuidValue).toHaveText(
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
  )

  await page.keyboard.press('Control+K')
  await expect(search).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(search).toBeHidden()

  await page.keyboard.press('Control+Shift+C')
  await expect(page.getByRole('heading', { level: 1, name: 'Color Converter' })).toBeVisible()

  await page.keyboard.press('Control+1')
  await expect(
    page.getByRole('heading', { name: /Your entire dev toolkit/ })
  ).toBeVisible()
})

test('does not steal typing shortcuts from inputs and textareas', async () => {
  await dismissWelcome()
  await goTo('/tools/color')
  await expect(page.getByRole('heading', { level: 1, name: 'Color Converter' })).toBeVisible()

  const colorInput = page.getByLabel('Color value')
  await colorInput.fill('#FF0000')
  await expect(page.getByText('rgb(255, 0, 0)', { exact: true })).toBeVisible()

  await colorInput.focus()
  await page.keyboard.press('Control+K')
  await expect(
    page.getByRole('combobox', { name: 'Search tools, pages, actions…' })
  ).toBeHidden()
  await page.keyboard.press('Control+Shift+J')
  await expect(page.getByRole('heading', { level: 1, name: 'Color Converter' })).toBeVisible()

  await page.locator('body').click({ position: { x: 5, y: 300 } })
  await page.keyboard.press('Control+Shift+J')
  await expect(page.getByRole('heading', { level: 1, name: 'JSON Studio' })).toBeVisible()
})

test('renders every tool without runtime errors', async () => {
  await dismissWelcome()
  const pageErrors: string[] = []
  page.on('pageerror', (error) => pageErrors.push(error.message))

  const headings: Record<string, string> = {
    json: 'JSON Studio',
    base64: 'Base64 Toolkit',
    uuid: 'UUID Generator',
    hash: 'Hash Generator',
    diff: 'Text Diff',
    regex: 'Regex Tester',
    color: 'Color Converter',
    timestamp: 'Timestamp Converter',
    qr: 'QR Code Generator'
  }
  const ids = [
    'json', 'base64', 'uuid', 'hash', 'diff', 'regex', 'color', 'timestamp', 'qr',
    'url-encoder', 'html-entities', 'cron', 'regex-library', 'http-status', 'mime',
    'user-agent', 'markdown-table', 'unix-permissions', 'xml', 'html', 'css',
    'javascript', 'sql', 'yaml', 'toml', 'csv-json', 'markdown-preview', 'jwt',
    'password', 'secure-random', 'hmac', 'rsa', 'bcrypt', 'api-key', 'nanoid', 'ulid',
    'word-counter', 'character-counter', 'line-counter', 'text-case',
    'remove-duplicates', 'sort-lines', 'reverse-text', 'slug', 'lorem-ipsum', 'escape',
    'http-request', 'api-response', 'webhook-payload', 'og-preview', 'url-parser',
    'http-headers', 'robots-txt', 'openapi-viewer', 'query-string', 'curl-converter',
    'snippet-manager', 'gitignore-generator', 'changelog-generator',
    'docker-compose-formatter', 'env-editor', 'git-command-generator',
    'package-json-generator', 'semver-calculator', 'license-generator',
    'html-email-preview', 'svg-viewer', 'svg-optimizer', 'image-to-base64',
    'image-metadata', 'favicon-generator', 'css-animation', 'gradient-library',
    'flexbox-playground', 'grid-generator', 'transform-generator',
    'sql-schema-generator', 'sql-insert-generator', 'sqlite-viewer', 'csv-explorer',
    'connection-string', 'db-diagram', 'sql-query-builder', 'sql-validator',
    'sample-data', 'db-type-converter', 'image-resizer', 'image-format-converter',
    'image-color-picker', 'file-metadata', 'file-hash-checker', 'data-uri-generator',
    'pdf-metadata', 'pdf-merger', 'pdf-splitter', 'zip-inspector',
    'keyboard-shortcuts', 'markdown-editor', 'json-schema-generator',
    'developer-notes', 'project-structure'
  ]

  for (const id of ids) {
    await goTo(`/tools/${id}`)
    await expect(page.locator('h1').first()).toBeVisible()
    if (headings[id]) {
      await expect(page.getByRole('heading', { level: 1, name: headings[id] })).toBeVisible()
    }
    await expect(page.getByText('Something went wrong'), `tool crashed: ${id}`).toBeHidden()
  }

  await goTo('/tools/regex')
  await expect(page.getByRole('heading', { level: 1, name: 'Regex Tester' })).toBeVisible()
  await expect(page.getByText('2 matches').first()).toBeVisible()

  expect(pageErrors).toEqual([])
})
