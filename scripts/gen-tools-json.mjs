import { readFileSync, writeFileSync } from 'node:fs'
const toolsSrc = readFileSync('src/renderer/data/tools.tsx', 'utf8')
const re = /id:\s*'([^']+)'\s*,\s*path:[^,]+,\s*category:\s*'([^']+)'\s*,[\s\S]*?nameKey:\s*'([^']+)'\s*,\s*descriptionKey:\s*'([^']+)'/g
const tools = []
let m
while ((m = re.exec(toolsSrc)) !== null) {
  tools.push({ id: m[1], category: m[2], nameKey: m[3], descriptionKey: m[4] })
}
// resolve strings from translations + extra
const transFiles = ['src/renderer/i18n/translations.ts', 'src/renderer/i18n/extra.ts']
const dict = {}
for (const f of transFiles) {
  const s = readFileSync(f, 'utf8')
  const r = /"([^"]+)":\s*"((?:[^"\\]|\\.)*)"/g
  let mm
  while ((mm = r.exec(s)) !== null) {
    // only tr? We'll take last occurrence (baseTr/extraTr may override). Use tr dictionary by scanning tr object? Simpler: use tr strings.
    dict[mm[1]] = mm[2]
  }
}
// dict now has en keys mostly (en appears first then tr? Actually file has baseEn then baseTr then extraEn then extraTr). Last wins => tr? extraTr last. Good enough for Turkish site.
const out = tools.map((t) => ({
  id: t.id,
  category: t.category,
  name: dict[t.nameKey] ?? t.id,
  desc: dict[t.descriptionKey] ?? ''
}))
writeFileSync('site/assets/tools.json', JSON.stringify(out, null, 2), 'utf8')
console.log('tools:', out.length)
console.log('sample:', JSON.stringify(out[0]))
console.log('missing names:', out.filter((t) => t.name === t.id).length)
