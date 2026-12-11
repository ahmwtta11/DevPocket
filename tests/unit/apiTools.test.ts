import { describe, expect, it } from 'vitest'
import {
  buildQueryString,
  buildRobotsTxt,
  curlToFetch,
  curlToPython,
  detectBodyKind,
  extractOpenGraph,
  parseCurl,
  parseOpenApi,
  parseQueryString,
  parseRawHeaders,
  parseUrlParts,
  formatJsonBody
} from '@/lib/apiTools'

describe('query strings', () => {
  it('parses and builds encoded query strings', () => {
    const rows = parseQueryString('?q=dev pocket&lang=tr')
    expect(rows).toEqual([
      { key: 'q', value: 'dev pocket' },
      { key: 'lang', value: 'tr' }
    ])
    expect(buildQueryString(rows)).toBe('q=dev%20pocket&lang=tr')
    expect(buildQueryString(rows, false)).toBe('q=dev pocket&lang=tr')
  })

  it('skips rows without a key', () => {
    expect(buildQueryString([{ key: ' ', value: 'x' }, { key: 'a', value: '1' }])).toBe('a=1')
  })
})

describe('URL parsing', () => {
  it('splits every part of a URL', () => {
    const parts = parseUrlParts('https://user:pass@example.com:8443/path?tab=1#top')
    expect(parts?.protocol).toBe('https')
    expect(parts?.hostname).toBe('example.com')
    expect(parts?.port).toBe('8443')
    expect(parts?.pathname).toBe('/path')
    expect(parts?.query).toBe('?tab=1')
    expect(parts?.hash).toBe('#top')
  })

  it('adds https to a bare domain and rejects garbage', () => {
    expect(parseUrlParts('example.com/a')?.href).toBe('https://example.com/a')
    expect(parseUrlParts('not a url')).toBeNull()
  })
})

describe('headers', () => {
  it('parses raw headers and finds duplicates and bad lines', () => {
    const result = parseRawHeaders('Content-Type: application/json\nX-Test: 1\nX-Test: 2\nnonsense')
    expect(result.headers).toHaveLength(3)
    expect(result.duplicates).toEqual(['x-test'])
    expect(result.issues).toEqual(['nonsense'])
  })
})

describe('robots.txt', () => {
  it('writes rules and sitemaps in order', () => {
    const output = buildRobotsTxt({
      userAgent: '*',
      allow: ['/'],
      disallow: ['/admin', '/private'],
      sitemaps: ['https://example.com/sitemap.xml'],
      crawlDelay: '5'
    })
    expect(output).toContain('User-agent: *')
    expect(output).toContain('Disallow: /admin')
    expect(output).toContain('Crawl-delay: 5')
    expect(output.indexOf('Sitemap:')).toBeGreaterThan(output.indexOf('Crawl-delay:'))
  })
})

describe('open graph', () => {
  it('reads OG tags and falls back to the title', () => {
    const data = extractOpenGraph(
      '<html><head><title>Fallback</title><meta property="og:title" content="Card &amp; Co"><meta name="description" content="Desc"></head></html>'
    )
    expect(data.title).toBe('Card & Co')
    expect(data.description).toBe('Desc')
  })
})

describe('openapi', () => {
  it('lists every endpoint from YAML', () => {
    const summary = parseOpenApi(
      'openapi: 3.0.0\ninfo:\n  title: Demo\n  version: 2.0.0\npaths:\n  /items:\n    get:\n      summary: List\n    post:\n      summary: Create\n'
    )
    expect(summary.title).toBe('Demo')
    expect(summary.version).toBe('2.0.0')
    expect(summary.endpoints).toHaveLength(2)
    expect(summary.endpoints[1].method).toBe('POST')
  })

  it('throws on a document without paths', () => {
    expect(() => parseOpenApi('openapi: 3.0.0')).toThrow(/paths/)
  })
})

describe('curl', () => {
  it('parses method, headers and body', () => {
    const request = parseCurl(
      "curl -X POST 'https://api.example.com/items' -H 'Content-Type: application/json' -d '{\"a\":1}'"
    )
    expect(request.method).toBe('POST')
    expect(request.headers[0]).toEqual({ name: 'Content-Type', value: 'application/json' })
    expect(request.body).toBe('{"a":1}')
  })

  it('converts a request to fetch and Python', () => {
    const request = parseCurl("curl https://example.com -H 'Accept: text/html'")
    expect(request.method).toBe('GET')
    expect(curlToFetch(request)).toContain("await fetch('https://example.com'")
    expect(curlToPython(request)).toContain('requests.request')
  })
})

describe('body helpers', () => {
  it('detects and formats JSON bodies', () => {
    expect(detectBodyKind('application/json', '{"a":1}')).toBe('json')
    expect(detectBodyKind('', '<html></html>')).toBe('xml')
    expect(formatJsonBody('{"a":1}')).toBe('{\n  "a": 1\n}')
  })
})
