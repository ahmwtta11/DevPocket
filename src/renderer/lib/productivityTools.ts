export type JsonSchema = Record<string, unknown>

export function inferJsonSchema(value: unknown, title = 'GeneratedSchema'): JsonSchema {
  const root = inferNode(value, title)
  return {
    $schema: 'http://json-schema.org/draft-07/schema#',
    title,
    ...root
  }
}

function inferNode(value: unknown, key: string): JsonSchema {
  if (value === null) return { type: 'null', title: humanize(key) }
  if (Array.isArray(value)) {
    const items = value.length > 0 ? inferNode(value[0], singular(key)) : {}
    return { type: 'array', title: humanize(key), items }
  }
  if (typeof value === 'object') {
    const properties: Record<string, JsonSchema> = {}
    for (const [property, propertyValue] of Object.entries(value as Record<string, unknown>)) {
      properties[property] = inferNode(propertyValue, property)
    }
    return { type: 'object', title: humanize(key), properties, required: Object.keys(properties) }
  }
  if (typeof value === 'string') {
    const format = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)
      ? 'email'
      : /^\d{4}-\d{2}-\d{2}$/.test(value)
        ? 'date'
        : /^https?:\/\//.test(value)
          ? 'uri'
          : /^\d{4}-\d{2}-\d{2}T/.test(value)
            ? 'date-time'
            : undefined
    const node: JsonSchema = { type: 'string', title: humanize(key) }
    if (format) node.format = format
    return node
  }
  if (typeof value === 'number') {
    return { type: Number.isInteger(value) ? 'integer' : 'number', title: humanize(key) }
  }
  if (typeof value === 'boolean') return { type: 'boolean', title: humanize(key) }
  return {}
}

function humanize(key: string): string {
  const text = key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').trim()
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : key
}

function singular(key: string): string {
  return key.endsWith('ies') ? `${key.slice(0, -3)}y` : key.endsWith('s') ? key.slice(0, -1) : key
}

export interface TreeNode {
  name: string
  children: TreeNode[]
}

export function parseIndentedTree(input: string): TreeNode[] {
  const roots: TreeNode[] = []
  const stack: { node: TreeNode; indent: number }[] = []
  for (const rawLine of input.split(/\r?\n/)) {
    if (!rawLine.trim()) continue
    const cleaned = rawLine.replace(/[│├└─]/g, ' ')
    const indent = cleaned.match(/^ */)?.[0].length ?? 0
    const name = cleaned.trim().replace(/^[-*]\s*/, '').replace(/\/$/, '')
    if (!name) continue
    const node: TreeNode = { name, children: [] }
    while (stack.length > 0 && stack[stack.length - 1].indent >= indent) stack.pop()
    if (stack.length === 0) roots.push(node)
    else stack[stack.length - 1].node.children.push(node)
    stack.push({ node, indent })
  }
  return roots
}

export function renderTree(roots: TreeNode[]): string {
  const lines: string[] = []
  const walk = (nodes: TreeNode[], prefix: string) => {
    nodes.forEach((node, index) => {
      const last = index === nodes.length - 1
      lines.push(`${prefix}${last ? '└── ' : '├── '}${node.name}`)
      walk(node.children, `${prefix}${last ? '    ' : '│   '}`)
    })
  }
  walk(roots, '')
  return lines.join('\n')
}

export function treeToCommands(roots: TreeNode[]): string {
  const lines: string[] = []
  const walk = (nodes: TreeNode[], prefix: string) => {
    for (const node of nodes) {
      const path = prefix ? `${prefix}/${node.name}` : node.name
      const hasChildren = node.children.length > 0
      lines.push(hasChildren ? `mkdir -p "${path}"` : `touch "${path}"`)
      if (hasChildren) walk(node.children, path)
    }
  }
  walk(roots, '')
  return lines.join('\n')
}

export function countTreeNodes(roots: TreeNode[]): { folders: number; files: number } {
  let folders = 0
  let files = 0
  const walk = (nodes: TreeNode[]) => {
    for (const node of nodes) {
      if (node.children.length > 0) {
        folders++
        walk(node.children)
      } else {
        files++
      }
    }
  }
  walk(roots)
  return { folders, files }
}

export interface ShortcutEntry {
  id: string
  app: 'vscode' | 'browser' | 'terminal' | 'windows'
  keys: string
  en: string
  tr: string
}

export const SHORTCUTS: ShortcutEntry[] = [
  { id: 'vscode-palette', app: 'vscode', keys: 'Ctrl+Shift+P', en: 'Open the command palette', tr: 'Komut paletini aç' },
  { id: 'vscode-quickopen', app: 'vscode', keys: 'Ctrl+P', en: 'Quick open a file', tr: 'Hızlı dosya aç' },
  { id: 'vscode-terminal', app: 'vscode', keys: 'Ctrl+`', en: 'Toggle the integrated terminal', tr: 'Tümleşik terminali aç/kapat' },
  { id: 'vscode-sidebar', app: 'vscode', keys: 'Ctrl+B', en: 'Toggle the sidebar', tr: 'Kenar çubuğunu aç/kapat' },
  { id: 'vscode-comment', app: 'vscode', keys: 'Ctrl+/', en: 'Toggle a line comment', tr: 'Satır yorumunu aç/kapat' },
  { id: 'vscode-duplicate', app: 'vscode', keys: 'Shift+Alt+Down', en: 'Duplicate the current line', tr: 'Geçerli satırı çoğalt' },
  { id: 'vscode-move', app: 'vscode', keys: 'Alt+Up', en: 'Move the current line up', tr: 'Geçerli satırı yukarı taşı' },
  { id: 'vscode-multicursor', app: 'vscode', keys: 'Ctrl+D', en: 'Select the next occurrence', tr: 'Sonraki eşleşmeyi seç' },
  { id: 'vscode-rename', app: 'vscode', keys: 'F2', en: 'Rename the symbol', tr: 'Simgeyi yeniden adlandır' },
  { id: 'vscode-definition', app: 'vscode', keys: 'F12', en: 'Go to the definition', tr: 'Tanıma git' },
  { id: 'vscode-format', app: 'vscode', keys: 'Shift+Alt+F', en: 'Format the document', tr: 'Belgeyi biçimlendir' },
  { id: 'vscode-search', app: 'vscode', keys: 'Ctrl+Shift+F', en: 'Search across files', tr: 'Dosyalarda ara' },
  { id: 'vscode-replace', app: 'vscode', keys: 'Ctrl+H', en: 'Replace in the file', tr: 'Dosyada değiştir' },
  { id: 'vscode-fold', app: 'vscode', keys: 'Ctrl+Shift+[', en: 'Fold the region', tr: 'Bölgeyi katla' },
  { id: 'vscode-git', app: 'vscode', keys: 'Ctrl+Shift+G', en: 'Open source control', tr: 'Kaynak denetimini aç' },
  { id: 'browser-devtools', app: 'browser', keys: 'F12', en: 'Open developer tools', tr: 'Geliştirici araçlarını aç' },
  { id: 'browser-console', app: 'browser', keys: 'Ctrl+Shift+J', en: 'Open the console', tr: 'Konsolu aç' },
  { id: 'browser-inspect', app: 'browser', keys: 'Ctrl+Shift+C', en: 'Inspect an element', tr: 'Öğe incele' },
  { id: 'browser-reload', app: 'browser', keys: 'Ctrl+R', en: 'Reload the page', tr: 'Sayfayı yenile' },
  { id: 'browser-hardreload', app: 'browser', keys: 'Ctrl+Shift+R', en: 'Reload without cache', tr: 'Önbelleksiz yenile' },
  { id: 'browser-address', app: 'browser', keys: 'Ctrl+L', en: 'Focus the address bar', tr: 'Adres çubuğuna geç' },
  { id: 'browser-newtab', app: 'browser', keys: 'Ctrl+T', en: 'Open a new tab', tr: 'Yeni sekme aç' },
  { id: 'browser-closetab', app: 'browser', keys: 'Ctrl+W', en: 'Close the current tab', tr: 'Geçerli sekmeyi kapat' },
  { id: 'browser-reopen', app: 'browser', keys: 'Ctrl+Shift+T', en: 'Reopen the last tab', tr: 'Son sekmeyi yeniden aç' },
  { id: 'browser-find', app: 'browser', keys: 'Ctrl+F', en: 'Find on the page', tr: 'Sayfada bul' },
  { id: 'browser-source', app: 'browser', keys: 'Ctrl+U', en: 'View the page source', tr: 'Sayfa kaynağını gör' },
  { id: 'browser-network', app: 'browser', keys: 'Ctrl+Shift+E', en: 'Open the network panel', tr: 'Ağ panelini aç' },
  { id: 'terminal-clear', app: 'terminal', keys: 'Ctrl+L', en: 'Clear the terminal', tr: 'Terminali temizle' },
  { id: 'terminal-cancel', app: 'terminal', keys: 'Ctrl+C', en: 'Cancel the running command', tr: 'Çalışan komutu iptal et' },
  { id: 'terminal-eof', app: 'terminal', keys: 'Ctrl+D', en: 'Send end of file', tr: 'Dosya sonu gönder' },
  { id: 'terminal-history', app: 'terminal', keys: 'Ctrl+R', en: 'Search command history', tr: 'Komut geçmişinde ara' },
  { id: 'terminal-start', app: 'terminal', keys: 'Ctrl+A', en: 'Jump to line start', tr: 'Satır başına git' },
  { id: 'terminal-end', app: 'terminal', keys: 'Ctrl+E', en: 'Jump to line end', tr: 'Satır sonuna git' },
  { id: 'terminal-kill', app: 'terminal', keys: 'Ctrl+U', en: 'Clear before the cursor', tr: 'İmleçten öncesini sil' },
  { id: 'terminal-word', app: 'terminal', keys: 'Ctrl+W', en: 'Delete the previous word', tr: 'Önceki sözcüğü sil' },
  { id: 'terminal-search', app: 'terminal', keys: 'Ctrl+Shift+F', en: 'Search in Windows Terminal', tr: 'Windows Terminal içinde ara' },
  { id: 'windows-copy', app: 'windows', keys: 'Ctrl+C', en: 'Copy the selection', tr: 'Seçimi kopyala' },
  { id: 'windows-paste', app: 'windows', keys: 'Ctrl+V', en: 'Paste the clipboard', tr: 'Panoyu yapıştır' },
  { id: 'windows-cut', app: 'windows', keys: 'Ctrl+X', en: 'Cut the selection', tr: 'Seçimi kes' },
  { id: 'windows-undo', app: 'windows', keys: 'Ctrl+Z', en: 'Undo the last action', tr: 'Son işlemi geri al' },
  { id: 'windows-redo', app: 'windows', keys: 'Ctrl+Y', en: 'Redo the last action', tr: 'Son işlemi yinele' },
  { id: 'windows-lock', app: 'windows', keys: 'Win+L', en: 'Lock Windows', tr: 'Windows\'u kilitle' },
  { id: 'windows-explorer', app: 'windows', keys: 'Win+E', en: 'Open File Explorer', tr: 'Dosya Gezgini\'ni aç' },
  { id: 'windows-run', app: 'windows', keys: 'Win+R', en: 'Open the Run dialog', tr: 'Çalıştır penceresini aç' },
  { id: 'windows-settings', app: 'windows', keys: 'Win+I', en: 'Open Settings', tr: 'Ayarları aç' },
  { id: 'windows-snap', app: 'windows', keys: 'Win+Left', en: 'Snap the window left', tr: 'Pencereyi sola yasla' },
  { id: 'windows-desktop', app: 'windows', keys: 'Win+D', en: 'Show the desktop', tr: 'Masaüstünü göster' }
]

export function filterShortcuts(entries: ShortcutEntry[], query: string, app: string): ShortcutEntry[] {
  const term = query.trim().toLowerCase()
  return entries.filter((entry) => {
    if (app !== 'all' && entry.app !== app) return false
    if (!term) return true
    return `${entry.keys} ${entry.en} ${entry.tr}`.toLowerCase().includes(term)
  })
}
