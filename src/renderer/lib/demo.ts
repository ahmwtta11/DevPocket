/** True when the renderer runs as the public browser demo (no desktop bridge). */
export function isWebDemo(): boolean {
  if (typeof window === 'undefined') return false
  if (window.devpocket) return false
  return new URLSearchParams(window.location.search).get('demo') === '1'
}

export const WEB_DEMO = isWebDemo()
