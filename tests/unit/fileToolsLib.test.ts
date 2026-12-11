import { describe, expect, it } from 'vitest'
import {
  base64FromDataUrl,
  buildDataUri,
  dataUriCss,
  imageExtension,
  inspectZip,
  pdfPageRange,
  readPdfMetadata
} from '@/lib/fileTools'

function textBuffer(text: string): ArrayBuffer {
  const bytes = new TextEncoder().encode(text)
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer
}

describe('PDF metadata', () => {
  it('reads version, pages, info fields and encryption', () => {
    const pdf = [
      '%PDF-1.6',
      '1 0 obj << /Type /Pages /Count 3 >> endobj',
      '2 0 obj << /Type /Page >> endobj',
      '3 0 obj << /Info << /Title (Test Document) /Author (Ada Lovelace) /Producer (DevPocket) /CreationDate (D:20260101120000) >> >> endobj',
      'trailer << /Root 1 0 R >>',
      '%%EOF'
    ].join('\n')
    const meta = readPdfMetadata(textBuffer(pdf))
    expect(meta.version).toBe('1.6')
    expect(meta.pages).toBe(3)
    expect(meta.title).toBe('Test Document')
    expect(meta.author).toBe('Ada Lovelace')
    expect(meta.created).toBe('2026-01-01 12:00:00')
  })

  it('rejects files without a PDF header', () => {
    expect(() => readPdfMetadata(textBuffer('hello'))).toThrow(/PDF header/)
  })
})

describe('page ranges', () => {
  it('parses single pages and ranges', () => {
    expect(pdfPageRange('2', 5)).toEqual({ start: 1, end: 2 })
    expect(pdfPageRange('2-4', 5)).toEqual({ start: 1, end: 4 })
    expect(pdfPageRange('9', 5)).toBeNull()
    expect(pdfPageRange('4-2', 5)).toBeNull()
  })
})

describe('ZIP inspector', () => {
  it('rejects data that is not a zip archive', () => {
    expect(() => inspectZip(textBuffer('this is not a zip file at all'))).toThrow(/ZIP/)
  })
})

describe('data URIs', () => {
  it('builds and reads data URIs', () => {
    expect(buildDataUri('image/png', 'AAAA')).toBe('data:image/png;base64,AAAA')
    expect(base64FromDataUrl('data:image/png;base64,AAAA')).toBe('AAAA')
    expect(dataUriCss('data:image/png;base64,AAAA')).toContain('background-image')
  })

  it('maps mime types to extensions', () => {
    expect(imageExtension('image/jpeg')).toBe('jpg')
    expect(imageExtension('image/webp')).toBe('webp')
    expect(imageExtension('image/unknown')).toBe('png')
  })
})
