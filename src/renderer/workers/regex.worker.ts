import { findRegexMatches, type RegexMatch } from '@/lib/regex'

interface RegexWorkerRequest {
  pattern: string
  flags: string
  text: string
  maxMatches: number
}

type RegexWorkerResponse =
  | { ok: true; matches: RegexMatch[]; truncated: boolean }
  | { ok: false; message: string }

const respond = (payload: RegexWorkerResponse): void => {
  ;(self as unknown as { postMessage: (value: RegexWorkerResponse) => void }).postMessage(payload)
}

self.addEventListener('message', (event: MessageEvent<RegexWorkerRequest>) => {
  const { pattern, flags, text, maxMatches } = event.data
  try {
    const result = findRegexMatches(pattern, flags, text, maxMatches)
    respond({ ok: true, matches: result.matches, truncated: result.truncated })
  } catch (error) {
    respond({
      ok: false,
      message: error instanceof Error ? error.message : 'Invalid regular expression'
    })
  }
})
