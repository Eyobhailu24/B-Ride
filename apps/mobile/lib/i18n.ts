import { getLocales } from 'expo-localization'
import { I18n } from 'i18n-js'
import am from '../locales/am'
import en from '../locales/en'

const i18n = new I18n({ en, am })
i18n.defaultLocale = 'am'
i18n.enableFallback = true

const deviceLanguage = getLocales()[0]?.languageCode
i18n.locale = deviceLanguage === 'en' ? 'en' : 'am'

const listeners = new Set<() => void>()

export type AppLocale = 'en' | 'am'

export function t(key: string, options?: Record<string, string | number>): string {
  return i18n.t(key, options)
}

export function getLocale(): AppLocale {
  return i18n.locale as AppLocale
}

export function setLocale(locale: AppLocale): void {
  i18n.locale = locale
  listeners.forEach((listener) => { listener() })
}

export function subscribeLocale(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export { i18n }
