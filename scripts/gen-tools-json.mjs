import { readFileSync, writeFileSync } from 'node:fs'

const toolsSrc = readFileSync('src/renderer/data/tools.tsx', 'utf8')
const re =
  /id:\s*'([^']+)'\s*,\s*path:[^,]+,\s*category:\s*'([^']+)'\s*,[\s\S]*?nameKey:\s*'([^']+)'\s*,\s*descriptionKey:\s*'([^']+)'/g
const tools = []
let m
while ((m = re.exec(toolsSrc)) !== null) {
  tools.push({ id: m[1], category: m[2], nameKey: m[3], descriptionKey: m[4] })
}

function parseObjectBlock(source, varName) {
  const reStart = new RegExp(`(?:^|\\n)(?:export )?const ${varName}\\b`)
  const mStart = reStart.exec(source)
  if (!mStart) return {}
  const braceStart = source.indexOf('{', mStart.index)
  const rest = source.slice(braceStart)
  const nextMatch = /\r?\n(?:export )?const /.exec(rest)
  const slice = nextMatch ? rest.slice(0, nextMatch.index) : rest
  const dict = {}
  const entryRe = /"([^"]+)":\s*"((?:[^"\\]|\\.)*)"/g
  let mm
  while ((mm = entryRe.exec(slice)) !== null) {
    dict[mm[1]] = JSON.parse(`"${mm[2]}"`)
  }
  return dict
}

const transSrc = readFileSync('src/renderer/i18n/translations.ts', 'utf8')
const extraSrc = readFileSync('src/renderer/i18n/extra.ts', 'utf8')

const en = {
  ...parseObjectBlock(transSrc, 'baseEn'),
  ...parseObjectBlock(extraSrc, 'extraEn')
}
const tr = {
  ...parseObjectBlock(transSrc, 'baseTr'),
  ...parseObjectBlock(extraSrc, 'extraTr')
}

const out = tools.map((t) => ({
  id: t.id,
  category: t.category,
  tr: {
    name: tr[t.nameKey] ?? en[t.nameKey] ?? t.id,
    desc: tr[t.descriptionKey] ?? en[t.descriptionKey] ?? ''
  },
  en: {
    name: en[t.nameKey] ?? tr[t.nameKey] ?? t.id,
    desc: en[t.descriptionKey] ?? tr[t.descriptionKey] ?? ''
  }
}))

writeFileSync('site/assets/tools.json', JSON.stringify(out, null, 2), 'utf8')
console.log('tools:', out.length)
console.log('sample:', JSON.stringify(out[0]))
console.log('missing tr:', out.filter((t) => t.tr.name === t.id).length)
console.log('missing en:', out.filter((t) => t.en.name === t.id).length)
