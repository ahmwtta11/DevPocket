import { parse as parseYaml } from 'yaml'

export interface QueryRow {
  key: string
  value: string
}

export interface UrlParts {
  href: string
  protocol: string
  username: string
  password: string
  hostname: string
  port: string
  origin: string
  pathname: string
  query: string
  hash: string
}

export class ToolError extends Error {}

export function parseQueryString(input: string): QueryRow[] {
  const text = input.replace(/^\?/, '')
  const params = new URLSearchParams(text)
  const rows: QueryRow[] = []
  params.forEach((value, key) => rows.push({ key, value }))
  return rows
}

export function buildQueryString(rows: QueryRow[], encode = true): string {
  const parts: string[] = []
  for (const row of rows) {
    if (!row.key.trim()) continue
    if (encode) {
      parts.push(`${encodeURIComponent(row.key)}=${encodeURIComponent(row.value)}`)
    } else {
      parts.push(`${row.key}=${row.value}`)
    }
  }
  return parts.join('&')
}

export function parseUrlParts(input: string): UrlParts | null {
  const text = input.trim()
  if (!text) return null
  let url: URL
  try {
    url = new URL(text)
  } catch {
    if (/^[\w.-]+\.[a-z]{2,}(\/|$|\?|#)/i.test(text)) {
      try {
        url = new URL(`https://${text}`)
      } catch {
        return null
      }
    } else {
      return null
    }
  }
  return {
    href: url.href,
    protocol: url.protocol.replace(':', ''),
    username: url.username,
    password: url.password,
    hostname: url.hostname,
    port: url.port,
    origin: url.origin,
    pathname: url.pathname,
    query: url.search,
    hash: url.hash
  }
}

export interface HeaderEntry {
  name: string
  value: string
}

const HEADER_HINTS: Record<string, string> = {
  'content-type': 'The media type and character set of the body.',
  'content-length': 'The body size in bytes.',
  authorization: 'Credentials for the request. Never share this value.',
  cookie: 'Cookies sent with the request.',
  'set-cookie': 'A cookie the server asks the client to store.',
  'cache-control': 'Caching rules for browsers and proxies.',
  'user-agent': 'Identifies the client software.',
  accept: 'Media types the client can handle.',
  'accept-encoding': 'Compression formats the client supports.',
  'x-frame-options': 'Controls whether the page can be framed.',
  'content-security-policy': 'Restricts which sources the page can load.',
  'strict-transport-security': 'Tells browsers to use HTTPS only.',
  'access-control-allow-origin': 'CORS rule for which origins may read the response.',
  etag: 'A version tag for cache validation.',
  location: 'The target of a redirect or a created resource.',
  'www-authenticate': 'The authentication scheme the server expects.'
}

export function parseRawHeaders(text: string): { headers: HeaderEntry[]; duplicates: string[]; issues: string[] } {
  const headers: HeaderEntry[] = []
  const issues: string[] = []
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trimEnd()
    if (!line.trim()) continue
    if (/^HTTP\/\d(\.\d)?\s+\d{3}/i.test(line)) continue
    const separator = line.indexOf(':')
    if (separator <= 0) {
      issues.push(line.slice(0, 80))
      continue
    }
    const name = line.slice(0, separator).trim()
    const value = line.slice(separator + 1).trim()
    if (!/^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/.test(name)) {
      issues.push(line.slice(0, 80))
      continue
    }
    headers.push({ name, value })
  }
  const seen = new Set<string>()
  const duplicates: string[] = []
  for (const header of headers) {
    const key = header.name.toLowerCase()
    if (seen.has(key) && !duplicates.includes(key)) duplicates.push(key)
    seen.add(key)
  }
  return { headers, duplicates, issues }
}

export function headerHint(name: string): string | undefined {
  return HEADER_HINTS[name.toLowerCase()]
}

export interface RobotsOptions {
  userAgent: string
  allow: string[]
  disallow: string[]
  sitemaps: string[]
  crawlDelay: string
}

export function buildRobotsTxt(options: RobotsOptions): string {
  const lines: string[] = []
  const agent = options.userAgent.trim() || '*'
  lines.push(`User-agent: ${agent}`)
  for (const path of options.allow) {
    if (path.trim()) lines.push(`Allow: ${path.trim()}`)
  }
  for (const path of options.disallow) {
    if (path.trim()) lines.push(`Disallow: ${path.trim()}`)
  }
  if (options.crawlDelay.trim()) lines.push(`Crawl-delay: ${options.crawlDelay.trim()}`)
  if (options.sitemaps.length > 0) {
    lines.push('')
    for (const sitemap of options.sitemaps) {
      if (sitemap.trim()) lines.push(`Sitemap: ${sitemap.trim()}`)
    }
  }
  return lines.join('\n')
}

export interface OgData {
  title: string
  description: string
  image: string
  url: string
  siteName: string
  type: string
  twitterCard: string
  twitterTitle: string
  twitterImage: string
}

function decodeEntities(value: string): string {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
}

export function extractOpenGraph(html: string): OgData {
  const meta = new Map<string, string>()
  for (const match of html.matchAll(/<meta\s+([^>]+?)\/?>/gi)) {
    const attributes = match[1]
    const property =
      attributes.match(/(?:property|name)\s*=\s*["']([^"']+)["']/i)?.[1] ??
      attributes.match(/content\s*=\s*["']([^"']+)["']/i)?.[1]
    const content = attributes.match(/content\s*=\s*["']([^"']*)["']/i)?.[1]
    const key = attributes.match(/(?:property|name)\s*=\s*["']([^"']+)["']/i)?.[1]
    if (key && content) meta.set(key.toLowerCase(), decodeEntities(content.trim()))
    else if (property) meta.set(property.toLowerCase(), '')
  }
  const titleTag = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() ?? ''
  return {
    title: meta.get('og:title') || titleTag,
    description: meta.get('og:description') || meta.get('description') || '',
    image: meta.get('og:image') || '',
    url: meta.get('og:url') || '',
    siteName: meta.get('og:site_name') || meta.get('twitter:site') || '',
    type: meta.get('og:type') || 'website',
    twitterCard: meta.get('twitter:card') || '',
    twitterTitle: meta.get('twitter:title') || '',
    twitterImage: meta.get('twitter:image') || ''
  }
}

export interface OpenApiEndpoint {
  method: string
  path: string
  summary: string
  tags: string[]
}

export interface OpenApiSummary {
  title: string
  version: string
  description: string
  servers: string[]
  endpoints: OpenApiEndpoint[]
  schemas: string[]
}

export function parseOpenApi(input: string): OpenApiSummary {
  let document: unknown
  try {
    document = parseYaml(input)
  } catch (error) {
    throw new ToolError(error instanceof Error ? error.message : String(error))
  }
  if (!document || typeof document !== 'object') throw new ToolError('The document is empty.')
  const doc = document as Record<string, any>
  const paths = doc.paths
  if (!paths || typeof paths !== 'object') throw new ToolError('No "paths" object was found.')
  const endpoints: OpenApiEndpoint[] = []
  const methods = ['get', 'post', 'put', 'patch', 'delete', 'head', 'options', 'trace']
  for (const [path, value] of Object.entries(paths as Record<string, any>)) {
    if (!value || typeof value !== 'object') continue
    for (const method of methods) {
      const operation = (value as Record<string, any>)[method]
      if (!operation) continue
      endpoints.push({
        method: method.toUpperCase(),
        path,
        summary: typeof operation.summary === 'string' ? operation.summary : '',
        tags: Array.isArray(operation.tags) ? operation.tags.map(String) : []
      })
    }
  }
  const info = doc.info && typeof doc.info === 'object' ? doc.info : {}
  const components = doc.components?.schemas ?? doc.definitions ?? {}
  return {
    title: typeof info.title === 'string' ? info.title : '',
    version: typeof info.version === 'string' ? info.version : '',
    description: typeof info.description === 'string' ? info.description : '',
    servers: Array.isArray(doc.servers)
      ? doc.servers.map((server: any) => String(server?.url ?? '')).filter(Boolean)
      : typeof doc.host === 'string'
        ? [`${doc.schemes?.[0] ?? 'https'}://${doc.host}${doc.basePath ?? ''}`]
        : [],
    endpoints,
    schemas: Object.keys(components)
  }
}

export type WebhookProvider = 'github' | 'stripe' | 'generic'

export function buildWebhookPayload(provider: WebhookProvider, event: string, message: string): string {
  const now = Math.floor(Date.now() / 1000)
  if (provider === 'github') {
    return JSON.stringify(
      {
        action: event || 'opened',
        number: 42,
        repository: { full_name: 'devpocket/example', private: false },
        sender: { login: 'octocat', type: 'User' },
        pull_request: {
          title: message || 'Add webhook payload generator',
          state: 'open',
          merged: false,
          created_at: new Date().toISOString()
        }
      },
      null,
      2
    )
  }
  if (provider === 'stripe') {
    return JSON.stringify(
      {
        id: `evt_${Math.random().toString(36).slice(2, 12)}`,
        object: 'event',
        type: event || 'payment_intent.succeeded',
        created: now,
        livemode: false,
        data: {
          object: {
            id: `pi_${Math.random().toString(36).slice(2, 12)}`,
            object: 'payment_intent',
            amount: 1999,
            currency: 'usd',
            status: 'succeeded',
            description: message || 'DevPocket subscription'
          }
        }
      },
      null,
      2
    )
  }
  return JSON.stringify(
    {
      id: crypto.randomUUID(),
      event: event || 'example.created',
      createdAt: new Date().toISOString(),
      data: { message: message || 'Hello from DevPocket', attempt: 1 }
    },
    null,
    2
  )
}

export interface CurlRequest {
  method: string
  url: string
  headers: HeaderEntry[]
  body: string
  user: string
}

export function tokenizeCommand(input: string): string[] {
  const tokens: string[] = []
  let current = ''
  let quote: '"' | "'" | null = null
  const text = input.replace(/\\\r?\n/g, ' ')
  for (let index = 0; index < text.length; index++) {
    const char = text[index]
    if (quote) {
      if (char === quote) quote = null
      else if (char === '\\' && quote === '"' && index + 1 < text.length) {
        current += text[++index]
      } else current += char
      continue
    }
    if (char === '"' || char === "'") {
      quote = char
      continue
    }
    if (/\s/.test(char)) {
      if (current) {
        tokens.push(current)
        current = ''
      }
      continue
    }
    current += char
  }
  if (current) tokens.push(current)
  return tokens
}

export function parseCurl(input: string): CurlRequest {
  const tokens = tokenizeCommand(input.trim())
  if (tokens[0] !== 'curl') throw new ToolError('The command must start with "curl".')
  const request: CurlRequest = { method: 'GET', url: '', headers: [], body: '', user: '' }
  for (let index = 1; index < tokens.length; index++) {
    const token = tokens[index]
    if (token === '-X' || token === '--request') {
      request.method = (tokens[++index] ?? 'GET').toUpperCase()
    } else if (token === '-H' || token === '--header') {
      const header = tokens[++index] ?? ''
      const separator = header.indexOf(':')
      if (separator > 0) {
        request.headers.push({
          name: header.slice(0, separator).trim(),
          value: header.slice(separator + 1).trim()
        })
      }
    } else if (token === '-d' || token === '--data' || token === '--data-raw' || token === '--data-binary') {
      request.body = tokens[++index] ?? ''
      if (request.method === 'GET') request.method = 'POST'
    } else if (token === '-u' || token === '--user') {
      request.user = tokens[++index] ?? ''
    } else if (token === '--url') {
      request.url = tokens[++index] ?? ''
    } else if (token === '-I' || token === '--head') {
      request.method = 'HEAD'
    } else if (!token.startsWith('-') && !request.url) {
      request.url = token
    }
  }
  if (!request.url) throw new ToolError('The command has no URL.')
  return request
}

const quoteJs = (value: string) => `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`

export function curlToFetch(request: CurlRequest): string {
  const lines = [`const response = await fetch(${quoteJs(request.url)}, {`, `  method: '${request.method}',`]
  if (request.headers.length > 0) {
    lines.push('  headers: {')
    for (const header of request.headers) lines.push(`    ${quoteJs(header.name)}: ${quoteJs(header.value)},`)
    lines.push('  },')
  }
  if (request.body) lines.push(`  body: ${quoteJs(request.body)},`)
  lines.push('})', '', 'const data = await response.json()', 'console.log(data)')
  return lines.join('\n')
}

export function curlToPython(request: CurlRequest): string {
  const lines = ['import requests', '', `url = ${JSON.stringify(request.url)}`]
  if (request.headers.length > 0) {
    lines.push('headers = {')
    for (const header of request.headers) lines.push(`    ${JSON.stringify(header.name)}: ${JSON.stringify(header.value)},`)
    lines.push('}')
  }
  if (request.user) {
    const [username, password = ''] = request.user.split(':')
    lines.push(`auth = (${JSON.stringify(username)}, ${JSON.stringify(password)})`)
  }
  if (request.body) lines.push(`data = ${JSON.stringify(request.body)}`)
  const args = ['url', `method=${JSON.stringify(request.method)}`]
  if (request.headers.length > 0) args.push('headers=headers')
  if (request.body) args.push('data=data')
  if (request.user) args.push('auth=auth')
  lines.push('', `response = requests.request(${args.join(', ')})`, 'print(response.status_code)', 'print(response.text)')
  return lines.join('\n')
}

export function curlToGo(request: CurlRequest): string {
  const lines = ['package main', '', 'import (', '    "fmt"', '    "io"', '    "net/http"', '    "strings"', ')', '', 'func main() {']
  if (request.body) {
    lines.push(`    body := strings.NewReader(${JSON.stringify(request.body)})`)
    lines.push(`    req, err := http.NewRequest(${JSON.stringify(request.method)}, ${JSON.stringify(request.url)}, body)`)
  } else {
    lines.push(`    req, err := http.NewRequest(${JSON.stringify(request.method)}, ${JSON.stringify(request.url)}, nil)`)
  }
  lines.push('    if err != nil {', '        panic(err)', '    }')
  for (const header of request.headers) {
    lines.push(`    req.Header.Set(${JSON.stringify(header.name)}, ${JSON.stringify(header.value)})`)
  }
  lines.push('    res, err := http.DefaultClient.Do(req)', '    if err != nil {', '        panic(err)', '    }', '    defer res.Body.Close()', '    data, _ := io.ReadAll(res.Body)', '    fmt.Println(res.Status)', '    fmt.Println(string(data))', '}')
  return lines.join('\n')
}

export function curlToHttpie(request: CurlRequest): string {
  const parts = ['http', request.method, quoteJs(request.url)]
  for (const header of request.headers) parts.push(`${quoteJs(`${header.name}:${header.value}`)}`)
  if (request.user) parts.push(`--auth ${request.user}`)
  if (request.body) parts.push(`<<< ${quoteJs(request.body)}`)
  return parts.join(' ')
}

export function formatJsonBody(text: string): string {
  try {
    return JSON.stringify(JSON.parse(text), null, 2)
  } catch {
    return text
  }
}

export function detectBodyKind(contentType: string, body: string): 'json' | 'xml' | 'html' | 'text' {
  const type = contentType.toLowerCase()
  if (type.includes('json')) return 'json'
  if (type.includes('xml')) return 'xml'
  if (type.includes('html')) return 'html'
  const trimmed = body.trim()
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      JSON.parse(trimmed)
      return 'json'
    } catch {
      return 'text'
    }
  }
  if (trimmed.startsWith('<')) return 'xml'
  return 'text'
}
