import { describe, expect, it } from 'vitest'
import { decodeHtmlEntities, decodeUrl, encodeHtmlEntities, encodeUrl } from '@/lib/encoding'

describe('encoding', () => {
  it('encodes and decodes URL components and full URLs', () => {
    expect(encodeUrl('a b&c=d', 'component')).toBe('a%20b%26c%3Dd')
    expect(encodeUrl('https://devpocket.app/a b?x=1&y=2', 'full')).toBe(
      'https://devpocket.app/a%20b?x=1&y=2'
    )
    expect(decodeUrl('a%20b%26c%3Dd', 'component')).toBe('a b&c=d')
    expect(() => decodeUrl('%E0%A4%A', 'component')).toThrow()
  })

  it('encodes basic and non-ASCII HTML entities', () => {
    expect(encodeHtmlEntities('<a href="x">Tom & Jerry</a>', { encodeNonAscii: false, useNamedEntities: true })).toBe(
      '&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&lt;/a&gt;'
    )
    expect(encodeHtmlEntities('café', { encodeNonAscii: true, useNamedEntities: true })).toBe(
      'caf&#xE9;'
    )
    expect(encodeHtmlEntities('<', { encodeNonAscii: false, useNamedEntities: false })).toBe('&#60;')
  })

  it('decodes named, decimal and hexadecimal entities', () => {
    expect(decodeHtmlEntities('&lt;p&gt;Tom &amp; Jerry&nbsp;&#169;&#x1F600;&lt;/p&gt;')).toBe(
      '<p>Tom & Jerry\u00a0©😀</p>'
    )
    expect(decodeHtmlEntities('&unknown; &#xZZ;')).toBe('&unknown; &#xZZ;')
  })
})
