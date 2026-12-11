import { describe, expect, it } from 'vitest'
import {
  convertTextCase,
  escapeText,
  generateLorem,
  lineStats,
  removeDuplicateLines,
  reverseText,
  slugify,
  sortLines,
  textStats,
  unescapeText
} from '@/lib/text'

describe('text utilities', () => {
  it('counts words, characters, lines and bytes', () => {
    const stats = textStats('Hello world.\n\nSecond line!')
    expect(stats.words).toBe(4)
    expect(stats.lines).toBe(3)
    expect(stats.nonEmptyLines).toBe(2)
    expect(stats.sentences).toBe(2)
    expect(stats.paragraphs).toBe(2)
    expect(stats.characters).toBe(26)
    expect(stats.bytes).toBe(26)
  })

  it('reports line details', () => {
    const stats = lineStats('one\n\nlonger line\none')
    expect(stats.total).toBe(4)
    expect(stats.nonEmpty).toBe(3)
    expect(stats.empty).toBe(1)
    expect(stats.unique).toBe(3)
    expect(stats.longest).toBe('longer line')
  })

  it('converts cases including Turkish letters', () => {
    expect(convertTextCase('hello world', 'title')).toBe('Hello World')
    expect(convertTextCase('istanbul', 'title', 'tr-TR')).toBe('İstanbul')
    expect(convertTextCase('hello world', 'camel')).toBe('helloWorld')
    expect(convertTextCase('hello world', 'pascal')).toBe('HelloWorld')
    expect(convertTextCase('hello world', 'snake')).toBe('hello_world')
    expect(convertTextCase('hello world', 'kebab')).toBe('hello-world')
    expect(convertTextCase('hello world', 'constant')).toBe('HELLO_WORLD')
    expect(convertTextCase('hello WORLD', 'sentence')).toBe('Hello world')
    expect(convertTextCase('abc', 'alternating')).toBe('aBc')
    expect(convertTextCase('aBc', 'inverse')).toBe('AbC')
  })

  it('removes duplicate lines with options', () => {
    expect(
      removeDuplicateLines('a\nb\na\nA\n', {
        ignoreCase: true,
        trim: true,
        removeEmpty: true,
        keepLast: false
      })
    ).toBe('a\nb')
    expect(
      removeDuplicateLines('x\n y \nx', {
        ignoreCase: true,
        trim: true,
        removeEmpty: false,
        keepLast: true
      })
    ).toBe('y\nx')
  })

  it('sorts lines by text, number and length', () => {
    const options = {
      direction: 'asc' as const,
      ignoreCase: true,
      removeEmpty: true,
      trim: true
    }
    expect(sortLines('10\n2\n1', { ...options, mode: 'number' })).toBe('1\n2\n10')
    expect(sortLines('b\nA\nc', { ...options, mode: 'text' })).toBe('A\nb\nc')
    expect(sortLines('ccc\na\nbb', { ...options, mode: 'length' })).toBe('a\nbb\nccc')
    expect(sortLines('a\nb', { ...options, mode: 'text', direction: 'desc' })).toBe('b\na')
  })

  it('reverses characters, words and lines', () => {
    expect(reverseText('abc', 'characters')).toBe('cba')
    expect(reverseText('one two three', 'words')).toBe('three two one')
    expect(reverseText('a\nb\nc', 'lines')).toBe('c\nb\na')
  })

  it('slugifies Turkish characters and enforces length', () => {
    expect(
      slugify("İstanbul'da Güzel Günler", { separator: '-', lowercase: true, maxLength: 0 })
    ).toBe('istanbulda-guzel-gunler')
    expect(slugify('Hello World', { separator: '_', lowercase: false, maxLength: 8 })).toBe('Hello')
    expect(slugify('---Hello---', { separator: '-', lowercase: true, maxLength: 0 })).toBe('hello')
  })

  it('generates lorem text for each unit', () => {
    expect(generateLorem({ unit: 'words', count: 5, startWithLorem: false }).split(' ')).toHaveLength(5)
    expect(
      generateLorem({ unit: 'sentences', count: 2, startWithLorem: true }).startsWith('Lorem ipsum')
    ).toBe(true)
    const paragraphs = generateLorem({ unit: 'paragraphs', count: 2, startWithLorem: false })
    expect(paragraphs.split('\n\n')).toHaveLength(2)
  })

  it('escapes and unescapes JSON, JavaScript and SQL text', () => {
    const text = 'Line 1\n"quoted" \\ path\ttab'
    expect(unescapeText(escapeText(text, 'json'), 'json')).toBe(text)
    expect(unescapeText(escapeText(text, 'javascript'), 'javascript')).toBe(text)
    expect(unescapeText(escapeText("O'Brien", 'sql'), 'sql')).toBe("O'Brien")
    expect(escapeText("O'Brien", 'sql')).toBe("O''Brien")
    expect(() => unescapeText('bad \\u12', 'javascript')).not.toThrow()
  })
})
