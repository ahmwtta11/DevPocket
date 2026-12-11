import type { HashAlgorithm } from '@shared/ipc'

export async function hashFileBytes(file: File, algorithm: HashAlgorithm): Promise<string> {
  const buffer = await file.arrayBuffer()
  const digest = await crypto.subtle.digest(`SHA-${algorithm.slice(3).toUpperCase()}`, buffer)
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

export async function hashText(text: string, algorithm: HashAlgorithm): Promise<string> {
  const digest = await crypto.subtle.digest(`SHA-${algorithm.slice(3).toUpperCase()}`, new TextEncoder().encode(text))
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

export function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(reader.error ?? new Error('The file could not be read.'))
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.readAsDataURL(file)
  })
}

export function readAsArrayBuffer(file: Blob): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(reader.error ?? new Error('The file could not be read.'))
    reader.onload = () => resolve(reader.result as ArrayBuffer)
    reader.readAsArrayBuffer(file)
  })
}

export function isSmallEnough(size: number, limitMb = 25): boolean {
  return size <= limitMb * 1024 * 1024
}

export interface ZipEntry {
  name: string
  compressedSize: number
  uncompressedSize: number
  method: string
  modified: string
  isDirectory: boolean
}

export interface ZipInfo {
  entries: ZipEntry[]
  comment: string
  totalCompressed: number
  totalUncompressed: number
}

function dosDateTime(time: number, date: number): string {
  const day = date & 0x1f
  const month = (date >> 5) & 0x0f
  const year = 1980 + ((date >> 9) & 0x7f)
  const hours = (time >> 11) & 0x1f
  const minutes = (time >> 5) & 0x3f
  const seconds = (time & 0x1f) * 2
  if (!month) return ''
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')} ${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

const ZIP_METHODS: Record<number, string> = {
  0: 'Stored',
  8: 'Deflate',
  9: 'Deflate64',
  12: 'BZip2',
  14: 'LZMA',
  93: 'Zstandard'
}

export function inspectZip(buffer: ArrayBuffer): ZipInfo {
  const view = new DataView(buffer)
  const bytes = new Uint8Array(buffer)
  let eocd = -1
  for (let index = bytes.length - 22; index >= Math.max(0, bytes.length - 65_557); index--) {
    if (view.getUint32(index, true) === 0x06054b50) {
      eocd = index
      break
    }
  }
  if (eocd < 0) throw new Error('This file is not a ZIP archive or it has no central directory.')
  const count = view.getUint16(eocd + 10, true)
  const directoryOffset = view.getUint32(eocd + 16, true)
  const commentLength = view.getUint16(eocd + 20, true)
  const comment = new TextDecoder().decode(bytes.slice(eocd + 22, eocd + 22 + commentLength))
  const entries: ZipEntry[] = []
  let offset = directoryOffset
  const decoder = new TextDecoder()
  for (let index = 0; index < count; index++) {
    if (offset + 46 > bytes.length || view.getUint32(offset, true) !== 0x02014b50) break
    const method = view.getUint16(offset + 10, true)
    const time = view.getUint16(offset + 12, true)
    const date = view.getUint16(offset + 14, true)
    const compressedSize = view.getUint32(offset + 20, true)
    const uncompressedSize = view.getUint32(offset + 24, true)
    const nameLength = view.getUint16(offset + 28, true)
    const extraLength = view.getUint16(offset + 30, true)
    const entryCommentLength = view.getUint16(offset + 32, true)
    const name = decoder.decode(bytes.slice(offset + 46, offset + 46 + nameLength))
    entries.push({
      name,
      compressedSize,
      uncompressedSize,
      method: ZIP_METHODS[method] ?? `Method ${method}`,
      modified: dosDateTime(time, date),
      isDirectory: name.endsWith('/')
    })
    offset += 46 + nameLength + extraLength + entryCommentLength
  }
  return {
    entries,
    comment,
    totalCompressed: entries.reduce((sum, entry) => sum + entry.compressedSize, 0),
    totalUncompressed: entries.reduce((sum, entry) => sum + entry.uncompressedSize, 0)
  }
}

export interface PdfMetadata {
  version: string
  pages: number
  title: string
  author: string
  subject: string
  creator: string
  producer: string
  created: string
  modified: string
  encrypted: boolean
}

function pdfText(value: string): string {
  return value
    .replace(/^\uFEFF/, '')
    .replace(/\\([nrtbf()\\])/g, (_all, char: string) => ({ n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' })[char] ?? char)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 300)
}

function pdfDate(value: string): string {
  const match = value.match(/^(?:D:)?(\d{4})(\d{2})?(\d{2})?(\d{2})?(\d{2})?(\d{2})?/)
  if (!match) return value.trim()
  const [, year, month = '01', day = '01', hour = '00', minute = '00', second = '00'] = match
  return `${year}-${month}-${day} ${hour}:${minute}:${second}`
}

export function readPdfMetadata(buffer: ArrayBuffer): PdfMetadata {
  const bytes = new Uint8Array(buffer)
  const text = new TextDecoder('latin1').decode(bytes.slice(0, Math.min(bytes.length, 2_000_000)))
  const header = text.match(/%PDF-(\d\.\d)/)
  if (!header) throw new Error('This file has no PDF header.')
  const infoIndex = text.lastIndexOf('/Info')
  const info = infoIndex >= 0 ? text.slice(infoIndex, infoIndex + 4000) : text
  const read = (key: string) => {
    const match = info.match(new RegExp(`/${key}\\s*\\(([^)]*)\\)`))
    return match ? pdfText(match[1]) : ''
  }
  const readDate = (key: string) => {
    const match = info.match(new RegExp(`/${key}\\s*\\(([^)]*)\\)`))
    return match ? pdfDate(match[1]) : ''
  }
  const pageMatches = text.match(/\/Type\s*\/Page(?!s)/g)
  const countMatch = text.match(/\/Count\s+(\d+)/)
  const pages = countMatch ? Number(countMatch[1]) : pageMatches ? pageMatches.length : 0
  return {
    version: header[1],
    pages,
    title: read('Title'),
    author: read('Author'),
    subject: read('Subject'),
    creator: read('Creator'),
    producer: read('Producer'),
    created: readDate('CreationDate'),
    modified: readDate('ModDate'),
    encrypted: /\/Encrypt\b/.test(text)
  }
}

export function buildDataUri(mime: string, base64: string): string {
  return `data:${mime || 'application/octet-stream'};base64,${base64}`
}

export function base64FromDataUrl(dataUrl: string): string {
  const index = dataUrl.indexOf(',')
  return index >= 0 ? dataUrl.slice(index + 1) : dataUrl
}

export function dataUriCss(dataUri: string): string {
  return `background-image: url("${dataUri}");`
}

export async function resizeImageFile(
  file: File,
  width: number,
  height: number,
  format: 'image/png' | 'image/jpeg' | 'image/webp',
  quality: number
): Promise<Blob> {
  const url = URL.createObjectURL(file)
  try {
    const image = await loadImage(url)
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(width))
    canvas.height = Math.max(1, Math.round(height))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas is not available.')
    if (format === 'image/jpeg') {
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, canvas.width, canvas.height)
    }
    context.imageSmoothingQuality = 'high'
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The image could not be encoded.'))), format, quality)
    })
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('The image could not be loaded.'))
    image.src = src
  })
}

export function loadImageFile(file: File): Promise<HTMLImageElement> {
  return readAsDataUrl(file).then(loadImage)
}

export function imageExtension(mime: string): string {
  if (mime.includes('jpeg')) return 'jpg'
  if (mime.includes('webp')) return 'webp'
  if (mime.includes('svg')) return 'svg'
  if (mime.includes('gif')) return 'gif'
  return 'png'
}

export function downloadBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function pdfPageRange(input: string, pageCount: number): { start: number; end: number } | null {
  const match = input.trim().match(/^(\d+)\s*(?:-\s*(\d+))?$/)
  if (!match) return null
  const start = Number(match[1])
  const end = match[2] ? Number(match[2]) : start
  if (start < 1 || end < start || start > pageCount) return null
  return { start: start - 1, end: Math.min(end, pageCount) }
}
