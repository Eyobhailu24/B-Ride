import { useSyncExternalStore } from 'react'
import { getLocale, setLocale, subscribeLocale, t, type AppLocale } from '../lib/i18n'

export function useI18n(): {
  t: typeof t
  locale: AppLocale
  setLocale: (locale: AppLocale) => void
} {
  const locale = useSyncExternalStore(
    subscribeLocale,
    () => getLocale(),
    () => 'am' as AppLocale,
  )

  return {
    t,
    locale,
    setLocale,
  }
}
