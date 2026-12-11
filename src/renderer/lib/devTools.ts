export const GITIGNORE_TEMPLATES: Record<string, string> = {
  Node: `node_modules/
dist/
out/
build/
coverage/
.env
.env.*
!.env.example
npm-debug.log*
yarn-debug.log*
yarn-error.log*
.pnpm-store/
*.tsbuildinfo`,
  Python: `__pycache__/
*.py[cod]
*.egg-info/
.venv/
venv/
env/
.pytest_cache/
.mypy_cache/
.ruff_cache/
dist/
build/
.env`,
  Java: `*.class
target/
build/
.gradle/
*.jar
*.war
.idea/
*.iml`,
  Go: `bin/
*.exe
*.test
*.out
vendor/
.env`,
  Rust: `target/
Cargo.lock
*.profraw
.env`,
  macOS: `.DS_Store
.AppleDouble
.LSOverride
._*`,
  Windows: `Thumbs.db
ehthumbs.db
Desktop.ini
$RECYCLE.BIN/
*.lnk`,
  VS_Code: `.vscode/*
!.vscode/settings.json
!.vscode/extensions.json
!.vscode/launch.json`,
  JetBrains: `.idea/
*.iml
*.ipr
*.iws
out/`,
  Environment: `.env
.env.local
.env.*.local
!.env.example`
}

export const GITIGNORE_ORDER = [
  'Node',
  'Python',
  'Java',
  'Go',
  'Rust',
  'Environment',
  'VS_Code',
  'JetBrains',
  'macOS',
  'Windows'
]

export function generateGitignore(selected: string[]): string {
  const parts = GITIGNORE_ORDER.filter((name) => selected.includes(name)).map((name) => {
    return `# ${name.replace('_', ' ')}\n${GITIGNORE_TEMPLATES[name]}`
  })
  return parts.join('\n\n')
}

export interface ChangelogEntry {
  type: string
  scope: string
  text: string
  breaking: boolean
}

const CHANGELOG_SECTIONS: Record<string, string> = {
  feat: 'Added',
  fix: 'Fixed',
  perf: 'Changed',
  refactor: 'Changed',
  docs: 'Documentation',
  test: 'Testing',
  build: 'Build',
  ci: 'CI',
  chore: 'Maintenance',
  style: 'Style',
  revert: 'Reverted'
}

export function parseCommitLine(line: string): ChangelogEntry | null {
  const trimmed = line.replace(/^[-*]\s*/, '').trim()
  if (!trimmed) return null
  const match = trimmed.match(/^(\w+)(?:\(([^)]+)\))?(!)?:\s*(.+)$/)
  if (!match) {
    return { type: 'other', scope: '', text: trimmed, breaking: false }
  }
  return {
    type: match[1].toLowerCase(),
    scope: match[2] ?? '',
    text: match[4],
    breaking: Boolean(match[3]) || /BREAKING CHANGE/i.test(trimmed)
  }
}

export function generateChangelog(input: string, version: string, date: string): string {
  const entries = input
    .split(/\r?\n/)
    .map(parseCommitLine)
    .filter((entry): entry is ChangelogEntry => entry !== null)
  if (entries.length === 0) return ''

  const groups = new Map<string, ChangelogEntry[]>()
  for (const entry of entries) {
    const section = entry.breaking ? 'Breaking' : (CHANGELOG_SECTIONS[entry.type] ?? 'Other')
    const list = groups.get(section) ?? []
    list.push(entry)
    groups.set(section, list)
  }

  const order = ['Breaking', 'Added', 'Changed', 'Fixed', 'Documentation', 'Testing', 'Build', 'CI', 'Style', 'Maintenance', 'Reverted', 'Other']
  const lines = [`## [${version || 'Unreleased'}] - ${date || new Date().toISOString().slice(0, 10)}`, '']
  for (const section of order) {
    const list = groups.get(section)
    if (!list || list.length === 0) continue
    lines.push(`### ${section}`)
    for (const entry of list) {
      lines.push(`- ${entry.scope ? `**${entry.scope}:** ` : ''}${entry.text}`)
    }
    lines.push('')
  }
  return lines.join('\n').trimEnd()
}

export interface EnvEntry {
  key: string
  value: string
  comment: string
}

export function parseEnv(input: string): EnvEntry[] {
  const entries: EnvEntry[] = []
  let pendingComment = ''
  for (const rawLine of input.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line) {
      pendingComment = ''
      continue
    }
    if (line.startsWith('#')) {
      pendingComment = pendingComment ? `${pendingComment} ${line.slice(1).trim()}` : line.slice(1).trim()
      continue
    }
    const separator = line.indexOf('=')
    if (separator <= 0) continue
    let value = line.slice(separator + 1).trim()
    const quote = value[0]
    if ((quote === '"' || quote === "'") && value.endsWith(quote) && value.length > 1) {
      value = value.slice(1, -1)
    }
    entries.push({ key: line.slice(0, separator).trim(), value, comment: pendingComment })
    pendingComment = ''
  }
  return entries
}

export function serializeEnv(entries: EnvEntry[], maskSecrets = false): string {
  const lines: string[] = []
  for (const entry of entries) {
    if (!entry.key.trim()) continue
    if (entry.comment) lines.push(`# ${entry.comment}`)
    const needsQuotes = /\s|#/.test(entry.value)
    const value = maskSecrets && /secret|token|pass|key/i.test(entry.key) ? '********' : entry.value
    lines.push(`${entry.key.trim()}=${needsQuotes ? JSON.stringify(value) : value}`)
  }
  return lines.join('\n')
}

export type GitAction =
  | 'init'
  | 'clone'
  | 'status'
  | 'add'
  | 'commit'
  | 'branch'
  | 'checkout'
  | 'merge'
  | 'rebase'
  | 'push'
  | 'pull'
  | 'log'
  | 'stash'
  | 'tag'

export function buildGitCommand(action: GitAction, value: string, message: string): string {
  const target = value.trim()
  switch (action) {
    case 'init':
      return 'git init'
    case 'clone':
      return `git clone ${target || '<url>'}`
    case 'status':
      return 'git status'
    case 'add':
      return target ? `git add ${target}` : 'git add .'
    case 'commit':
      return `git commit -m ${JSON.stringify(message || 'Describe the change')}`
    case 'branch':
      return target ? `git checkout -b ${target}` : 'git branch'
    case 'checkout':
      return `git checkout ${target || '<branch>'}`
    case 'merge':
      return `git merge ${target || '<branch>'}`
    case 'rebase':
      return `git rebase ${target || '<branch>'}`
    case 'push':
      return target ? `git push origin ${target}` : 'git push'
    case 'pull':
      return target ? `git pull origin ${target}` : 'git pull'
    case 'log':
      return 'git log --oneline --graph --decorate -20'
    case 'stash':
      return message ? `git stash push -m ${JSON.stringify(message)}` : 'git stash'
    case 'tag':
      return target ? `git tag -a ${target} -m ${JSON.stringify(message || target)}` : 'git tag'
  }
}

export interface PackageJsonOptions {
  name: string
  version: string
  description: string
  author: string
  license: string
  main: string
  type: 'module' | 'commonjs'
  scripts: { name: string; command: string }[]
  keywords: string[]
  private: boolean
}

export function buildPackageJson(options: PackageJsonOptions): string {
  const scripts: Record<string, string> = {}
  for (const script of options.scripts) {
    if (script.name.trim()) scripts[script.name.trim()] = script.command.trim()
  }
  const document: Record<string, unknown> = {
    name: options.name.trim() || 'my-project',
    version: options.version.trim() || '1.0.0',
    description: options.description.trim(),
    type: options.type,
    main: options.main.trim() || 'index.js',
    scripts,
    keywords: options.keywords.filter(Boolean),
    author: options.author.trim(),
    license: options.license.trim() || 'MIT'
  }
  if (options.private) document.private = true
  return JSON.stringify(document, null, 2)
}

export interface SemVer {
  major: number
  minor: number
  patch: number
  prerelease: string
  build: string
}

export function parseSemVer(input: string): SemVer | null {
  const match = input.trim().replace(/^v/i, '').match(/^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+([0-9A-Za-z.-]+))?$/)
  if (!match) return null
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    prerelease: match[4] ?? '',
    build: match[5] ?? ''
  }
}

export function formatSemVer(version: SemVer): string {
  return `${version.major}.${version.minor}.${version.patch}${version.prerelease ? `-${version.prerelease}` : ''}${version.build ? `+${version.build}` : ''}`
}

export type BumpType = 'major' | 'minor' | 'patch' | 'premajor' | 'preminor' | 'prepatch' | 'prerelease'

export function bumpSemVer(input: string, type: BumpType): string {
  const version = parseSemVer(input)
  if (!version) return ''
  if (type === 'major') return `${version.major + 1}.0.0`
  if (type === 'minor') return `${version.major}.${version.minor + 1}.0`
  if (type === 'patch') return `${version.major}.${version.minor}.${version.patch + 1}`
  if (type === 'premajor') return `${version.major + 1}.0.0-0`
  if (type === 'preminor') return `${version.major}.${version.minor + 1}.0-0`
  if (type === 'prepatch') return `${version.major}.${version.minor}.${version.patch + 1}-0`
  const parts = version.prerelease.split('.')
  if (parts.length === 0 || !version.prerelease) {
    return `${version.major}.${version.minor}.${version.patch + 1}-0`
  }
  const last = parts[parts.length - 1]
  if (/^\d+$/.test(last)) parts[parts.length - 1] = String(Number(last) + 1)
  else parts.push('0')
  return `${version.major}.${version.minor}.${version.patch}-${parts.join('.')}`
}

export function compareSemVer(a: string, b: string): number {
  const left = parseSemVer(a)
  const right = parseSemVer(b)
  if (!left || !right) return 0
  for (const key of ['major', 'minor', 'patch'] as const) {
    if (left[key] !== right[key]) return left[key] > right[key] ? 1 : -1
  }
  if (left.prerelease === right.prerelease) return 0
  if (!left.prerelease) return 1
  if (!right.prerelease) return -1
  return left.prerelease > right.prerelease ? 1 : -1
}

export type LicenseId = 'MIT' | 'Apache-2.0' | 'BSD-3-Clause' | 'GPL-3.0'

export function generateLicense(id: LicenseId, author: string, year: string): string {
  const name = author.trim() || 'The Authors'
  const date = year.trim() || String(new Date().getFullYear())
  if (id === 'MIT') {
    return `MIT License\n\nCopyright (c) ${date} ${name}\n\nPermission is hereby granted, free of charge, to any person obtaining a copy\nof this software and associated documentation files (the "Software"), to deal\nin the Software without restriction, including without limitation the rights\nto use, copy, modify, merge, publish, distribute, sublicense, and/or sell\ncopies of the Software, and to permit persons to whom the Software is\nfurnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all\ncopies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\nIMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\nFITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\nAUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\nLIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\nOUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE\nSOFTWARE.`
  }
  if (id === 'Apache-2.0') {
    return `                                 Apache License
                           Version 2.0, January 2004
                        http://www.apache.org/licenses/

Copyright ${date} ${name}

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.`
  }
  if (id === 'BSD-3-Clause') {
    return `BSD 3-Clause License\n\nCopyright (c) ${date}, ${name}\nAll rights reserved.\n\nRedistribution and use in source and binary forms, with or without\nmodification, are permitted provided that the following conditions are met:\n\n1. Redistributions of source code must retain the above copyright notice, this\n   list of conditions and the following disclaimer.\n\n2. Redistributions in binary form must reproduce the above copyright notice,\n   this list of conditions and the following disclaimer in the documentation\n   and/or other materials provided with the distribution.\n\n3. Neither the name of the copyright holder nor the names of its\n   contributors may be used to endorse or promote products derived from\n   this software without specific prior written permission.\n\nTHIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"\nAND ANY EXPRESS OR IMPLIED WARRANTIES ARE DISCLAIMED.`
  }
  return `GNU GENERAL PUBLIC LICENSE
Version 3, 29 June 2007

Copyright (C) ${date} ${name}

This program is free software: you can redistribute it and/or modify it under
the terms of the GNU General Public License as published by the Free Software
Foundation, either version 3 of the License, or (at your option) any later
version.

This program is distributed in the hope that it will be useful, but WITHOUT
ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS
FOR A PARTICULAR PURPOSE. See the GNU General Public License for more
details.

You should have received a copy of the GNU General Public License along with
this program. If not, see <https://www.gnu.org/licenses/>.`
}

export function formatComposeDocument(input: string): { output: string; services: string[] } {
  return { output: input, services: [] }
}

export function naturalJson(value: unknown): string {
  return JSON.stringify(value, null, 2)
}
