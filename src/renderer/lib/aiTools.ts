import { encodeBase64, decodeBase64 } from './base64'
import { formatJson } from './json'
import { hashText } from './hash'
import { generateUUIDv4 } from './uuid'
import { convertTextCase } from './text'
import { slugify } from './text'
import { timestampToDate, dateToTimestamp } from './timestamp'
import type { HashAlgorithm } from '@shared/ipc'

export interface AiToolDeclaration {
  name: string
  description: string
  parameters: {
    type: 'object'
    properties: Record<string, { type: string; description: string; enum?: string[] }>
    required?: string[]
  }
}

export interface AiTool {
  declaration: AiToolDeclaration
  run: (args: Record<string, unknown>) => Promise<string> | string
}

function safeJson(value: unknown): string {
  try {
    return JSON.stringify(value)
  } catch {
    return String(value)
  }
}

export const aiTools: AiTool[] = [
  {
    declaration: {
      name: 'format_json',
      description: 'Format (pretty print) a JSON string with 2-space indentation.',
      parameters: { type: 'object', properties: { text: { type: 'string', description: 'JSON text to format' } }, required: ['text'] }
    },
    run: ({ text }) => {
      const result = formatJson(String(text ?? ''), 2)
      if (result.ok) return result.text
      return `Invalid JSON: ${result.error.message}`
    }
  },
  {
    declaration: {
      name: 'minify_json',
      description: 'Minify a JSON string (remove whitespace).',
      parameters: { type: 'object', properties: { text: { type: 'string', description: 'JSON text to minify' } }, required: ['text'] }
    },
    run: ({ text }) => {
      const result = formatJson(String(text ?? ''), 0)
      if (result.ok) return result.text
      return `Invalid JSON: ${result.error.message}`
    }
  },
  {
    declaration: {
      name: 'base64_encode',
      description: 'Encode plain text to Base64 (Unicode safe).',
      parameters: { type: 'object', properties: { text: { type: 'string', description: 'Text to encode' } }, required: ['text'] }
    },
    run: ({ text }) => encodeBase64(String(text ?? ''))
  },
  {
    declaration: {
      name: 'base64_decode',
      description: 'Decode a Base64 string to plain text.',
      parameters: { type: 'object', properties: { text: { type: 'string', description: 'Base64 to decode' } }, required: ['text'] }
    },
    run: ({ text }) => {
      const result = decodeBase64(String(text ?? ''))
      return result.ok ? result.text : `Decode failed: ${result.error}`
    }
  },
  {
    declaration: {
      name: 'hash_text',
      description: 'Compute a SHA-2 hash of text.',
      parameters: {
        type: 'object',
        properties: {
          text: { type: 'string', description: 'Text to hash' },
          algorithm: { type: 'string', description: 'Hash algorithm', enum: ['sha256', 'sha384', 'sha512'] }
        },
        required: ['text']
      }
    },
    run: async ({ text, algorithm }) => {
      const algo = (['sha256', 'sha384', 'sha512'].includes(String(algorithm)) ? String(algorithm) : 'sha256') as HashAlgorithm
      return await hashText(String(text ?? ''), algo)
    }
  },
  {
    declaration: {
      name: 'generate_uuid',
      description: 'Generate a random UUID v4.',
      parameters: { type: 'object', properties: {} }
    },
    run: () => generateUUIDv4()
  },
  {
    declaration: {
      name: 'url_encode',
      description: 'URL-encode a string.',
      parameters: { type: 'object', properties: { text: { type: 'string', description: 'Text to encode' } }, required: ['text'] }
    },
    run: ({ text }) => encodeURIComponent(String(text ?? ''))
  },
  {
    declaration: {
      name: 'url_decode',
      description: 'URL-decode a string.',
      parameters: { type: 'object', properties: { text: { type: 'string', description: 'Text to decode' } }, required: ['text'] }
    },
    run: ({ text }) => {
      try {
        return decodeURIComponent(String(text ?? ''))
      } catch {
        return 'Invalid URL-encoded text.'
      }
    }
  },
  {
    declaration: {
      name: 'text_case',
      description: 'Convert text to a different case.',
      parameters: {
        type: 'object',
        properties: {
          text: { type: 'string', description: 'Text to convert' },
          mode: {
            type: 'string',
            description: 'Target case',
            enum: ['upper', 'lower', 'title', 'sentence', 'camel', 'pascal', 'snake', 'kebab', 'constant']
          }
        },
        required: ['text', 'mode']
      }
    },
    run: ({ text, mode }) => convertTextCase(String(text ?? ''), (mode as never) ?? 'lower')
  },
  {
    declaration: {
      name: 'slugify',
      description: 'Turn text into a URL slug.',
      parameters: { type: 'object', properties: { text: { type: 'string', description: 'Text to slugify' } }, required: ['text'] }
    },
    run: ({ text }) => slugify(String(text ?? ''), { separator: '-', lowercase: true, maxLength: 0 })
  },
  {
    declaration: {
      name: 'count_words',
      description: 'Count words, characters and lines in text.',
      parameters: { type: 'object', properties: { text: { type: 'string', description: 'Text to count' } }, required: ['text'] }
    },
    run: ({ text }) => {
      const value = String(text ?? '')
      const words = value.trim() ? value.trim().split(/\s+/).length : 0
      const chars = value.length
      const lines = value ? value.split(/\n/).length : 0
      return `words: ${words}, characters: ${chars}, lines: ${lines}`
    }
  },
  {
    declaration: {
      name: 'timestamp_to_date',
      description: 'Convert a Unix timestamp to a date string.',
      parameters: {
        type: 'object',
        properties: {
          timestamp: { type: 'string', description: 'Unix timestamp' },
          unit: { type: 'string', description: 'Unit', enum: ['seconds', 'milliseconds'] }
        },
        required: ['timestamp']
      }
    },
    run: ({ timestamp, unit }) => {
      const result = timestampToDate(String(timestamp ?? ''), (unit === 'milliseconds' ? 'milliseconds' : 'seconds'))
      if (!result.ok) return `Invalid timestamp: ${result.reason}`
      return `${result.date.toISOString()} (local: ${result.date.toString()})`
    }
  },
  {
    declaration: {
      name: 'date_to_timestamp',
      description: 'Convert an ISO date string to a Unix timestamp.',
      parameters: { type: 'object', properties: { iso: { type: 'string', description: 'ISO date string' } }, required: ['iso'] }
    },
    run: ({ iso }) => {
      const date = new Date(String(iso ?? ''))
      if (Number.isNaN(date.getTime())) return 'Invalid date.'
      const result = dateToTimestamp(date)
      if (!result) return 'Could not convert.'
      return `seconds: ${result.seconds}, milliseconds: ${result.milliseconds}`
    }
  },
  {
    declaration: {
      name: 'generate_password',
      description: 'Generate a strong random password.',
      parameters: {
        type: 'object',
        properties: {
          length: { type: 'number', description: 'Length (8-64)' }
        }
      }
    },
    run: ({ length }) => {
      const size = Math.min(64, Math.max(8, Number(length) || 16))
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()-_=+'
      const bytes = crypto.getRandomValues(new Uint8Array(size))
      return Array.from(bytes, (b) => chars[b % chars.length]).join('')
    }
  }
]

export const aiToolDeclarations = aiTools.map((tool) => ({
  name: tool.declaration.name,
  description: tool.declaration.description,
  parameters: tool.declaration.parameters
}))

export async function runAiTool(name: string, args: Record<string, unknown>): Promise<string> {
  const tool = aiTools.find((item) => item.declaration.name === name)
  if (!tool) return `Unknown tool: ${name}`
  try {
    return await tool.run(args)
  } catch (error) {
    return `Tool error: ${error instanceof Error ? error.message : String(error)}`
  }
}

export function prettyArgs(args: Record<string, unknown>): string {
  return safeJson(args)
}