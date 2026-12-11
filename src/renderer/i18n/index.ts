import { useCallback } from 'react'
import { usePreferences } from '@/stores/preferences'
import { dictionaries, type Language, type TranslationKey } from './translations'

export type { Language, TranslationKey }
export { dictionaries }

export type TranslationValues = Record<string, string | number>

export function translate(
  language: Language,
  key: string,
  values?: TranslationValues
): string {
  const template = (dictionaries[language] as Record<string,string>)[key] ?? (dictionaries.en as Record<string,string>)[key]
  if (!values) return template
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = values[name]
    return value === undefined ? match : String(value)
  })
}

export function localeFor(language: Language): string {
  return language === 'tr' ? 'tr-TR' : 'en-US'
}

export function useI18n() {
  const language = usePreferences((state) => state.language)
  const t = useCallback(
    (key: string, values?: TranslationValues) => translate(language, key, values),
    [language]
  )
  return { t, language, locale: localeFor(language) }
}
