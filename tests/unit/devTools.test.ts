import { describe, expect, it } from 'vitest'
import {
  GITIGNORE_ORDER,
  buildGitCommand,
  buildPackageJson,
  bumpSemVer,
  compareSemVer,
  generateChangelog,
  generateGitignore,
  generateLicense,
  parseEnv,
  parseSemVer,
  serializeEnv
} from '@/lib/devTools'

describe('gitignore generator', () => {
  it('joins selected templates in a stable order', () => {
    const output = generateGitignore(['Environment', 'Node'])
    expect(output.indexOf('# Node')).toBeLessThan(output.indexOf('# Environment'))
    expect(output).toContain('node_modules/')
    expect(output).toContain('.env')
  })

  it('returns an empty string when nothing is selected', () => {
    expect(generateGitignore([])).toBe('')
    expect(GITIGNORE_ORDER).toContain('Windows')
  })
})

describe('changelog generator', () => {
  it('groups conventional commits and marks breaking changes', () => {
    const output = generateChangelog('feat(api): add tools\nfix: crash\ndocs: readme\nfeat!: new API', '1.2.0', '2026-01-01')
    expect(output).toContain('## [1.2.0] - 2026-01-01')
    expect(output).toContain('### Breaking')
    expect(output).toContain('### Added')
    expect(output).toContain('**api:** add tools')
  })

  it('returns empty output for empty input', () => {
    expect(generateChangelog('', '1.0.0', '')).toBe('')
  })
})

describe('env editor', () => {
  it('parses comments and quoted values, then serializes them', () => {
    const entries = parseEnv('# API\nAPI_URL="https://example.com"\nDEBUG=true')
    expect(entries).toEqual([
      { key: 'API_URL', value: 'https://example.com', comment: 'API' },
      { key: 'DEBUG', value: 'true', comment: '' }
    ])
    const text = serializeEnv(entries)
    expect(text).toContain('# API')
    expect(text).toContain('API_URL=https://example.com')
  })

  it('masks secret values', () => {
    const text = serializeEnv([{ key: 'API_KEY', value: 'abc', comment: '' }], true)
    expect(text).toBe('API_KEY=********')
  })
})

describe('git command builder', () => {
  it('quotes commit messages', () => {
    expect(buildGitCommand('commit', '', 'Fix "quotes"')).toBe('git commit -m "Fix \\"quotes\\""')
    expect(buildGitCommand('checkout', '', '')).toBe('git checkout <branch>')
  })
})

describe('package.json generator', () => {
  it('builds a script map and keeps private flag', () => {
    const output = buildPackageJson({
      name: 'demo',
      version: '1.0.0',
      description: '',
      author: '',
      license: 'MIT',
      main: 'index.js',
      type: 'module',
      scripts: [{ name: 'dev', command: 'vite' }],
      keywords: ['a'],
      private: true
    })
    const parsed = JSON.parse(output)
    expect(parsed.scripts.dev).toBe('vite')
    expect(parsed.private).toBe(true)
    expect(parsed.type).toBe('module')
  })
})

describe('semver', () => {
  it('parses and formats versions with prerelease data', () => {
    const version = parseSemVer('v2.1.0-beta.1+build')
    expect(version).toEqual({ major: 2, minor: 1, patch: 0, prerelease: 'beta.1', build: 'build' })
    expect(parseSemVer('1.2')).toBeNull()
  })

  it('bumps all release types', () => {
    expect(bumpSemVer('1.2.3', 'major')).toBe('2.0.0')
    expect(bumpSemVer('1.2.3', 'minor')).toBe('1.3.0')
    expect(bumpSemVer('1.2.3', 'patch')).toBe('1.2.4')
    expect(bumpSemVer('1.2.3', 'premajor')).toBe('2.0.0-0')
    expect(bumpSemVer('1.2.3-beta.1', 'prerelease')).toBe('1.2.3-beta.2')
  })

  it('compares versions including prereleases', () => {
    expect(compareSemVer('1.2.3', '1.2.4')).toBe(-1)
    expect(compareSemVer('2.0.0', '1.9.9')).toBe(1)
    expect(compareSemVer('1.0.0-beta', '1.0.0')).toBe(-1)
  })
})

describe('license generator', () => {
  it('fills the year and author', () => {
    const text = generateLicense('MIT', 'Ada', '2026')
    expect(text).toContain('Copyright (c) 2026 Ada')
    expect(generateLicense('Apache-2.0', 'Ada', '2026')).toContain('Apache License')
  })
})
