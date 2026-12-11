import type { Language } from '@/i18n/translations'

export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(' ')
}

export function formatNumber(value: number, language: Language = 'en'): string {
  return new Intl.NumberFormat(language === 'tr' ? 'tr-TR' : 'en-US').format(value)
}

export function formatBytes(bytes: number, language: Language = 'en'): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '—'
  if (bytes < 1024) {
    return `${formatNumber(bytes, language)} B`
  }
  const units = ['KB', 'MB', 'GB', 'TB']
  let value = bytes / 1024
  let index = 0
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024
    index += 1
  }
  const formatted = new Intl.NumberFormat(language === 'tr' ? 'tr-TR' : 'en-US', {
    maximumFractionDigits: value >= 100 ? 0 : 1
  }).format(value)
  return `${formatted} ${units[index]}`
}

export function formatDateTime(
  date: Date,
  language: Language,
  options: Intl.DateTimeFormatOptions
): string {
  return new Intl.DateTimeFormat(language === 'tr' ? 'tr-TR' : 'en-US', options).format(date)
}

export function stripIpcError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error)
  return message.replace(/^Error invoking remote method '[^']+':\s*(?:Error:\s*)?/i, '')
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

export function countCharacters(value: string): number {
  return Array.from(value).length
}

export function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName.toLowerCase()
  if (tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable) {
    return true
  }
  const editableHost = target.closest('[contenteditable]')
  const attribute = editableHost?.getAttribute('contenteditable')?.toLowerCase()
  return attribute !== undefined && attribute !== null && attribute !== 'false'
}

export function getGreetingKey(date = new Date()): 'dashboard.greeting.morning' | 'dashboard.greeting.afternoon' | 'dashboard.greeting.evening' {
  const hour = date.getHours()
  if (hour < 12) return 'dashboard.greeting.morning'
  if (hour < 18) return 'dashboard.greeting.afternoon'
  return 'dashboard.greeting.evening'
}

export function formatRelativeTime(timestamp: number, language: Language = 'en'): string {
  const difference = timestamp - Date.now()
  const absolute = Math.abs(difference)
  const formatter = new Intl.RelativeTimeFormat(language === 'tr' ? 'tr-TR' : 'en-US', {
    numeric: 'auto'
  })

  if (absolute < 60_000) return formatter.format(Math.round(difference / 1_000), 'second')
  if (absolute < 3_600_000) return formatter.format(Math.round(difference / 60_000), 'minute')
  if (absolute < 86_400_000) return formatter.format(Math.round(difference / 3_600_000), 'hour')
  return formatter.format(Math.round(difference / 86_400_000), 'day')
}
