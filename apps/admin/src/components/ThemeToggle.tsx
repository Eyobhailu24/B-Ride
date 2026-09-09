'use client'

import { useEffect, useState } from 'react'
import { useIsHydrated } from '../lib/client-store'

const STORAGE_KEY = 'admin_theme'

function readStoredPreference(): boolean {
  if (typeof window === 'undefined') {
    return false
  }

  try {
    const stored = localStorage.getItem(STORAGE_KEY)

    if (stored) {
      return stored === 'dark'
    }
  } catch {
    // Fall through to the system preference.
  }

  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

export function ThemeToggle(): React.JSX.Element {
  const isHydrated = useIsHydrated()
  const [override, setOverride] = useState<boolean | null>(null)

  const isDark = override ?? (isHydrated ? readStoredPreference() : false)

  // Writing the class is a side effect on an external system (the DOM), which
  // is what effects are for — no state is set here.
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
  }, [isDark])

  const toggle = (): void => {
    const next = !isDark
    setOverride(next)

    try {
      localStorage.setItem(STORAGE_KEY, next ? 'dark' : 'light')
    } catch {
      // Persisting the preference is a convenience, not a requirement.
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Toggle theme"
      aria-pressed={isDark}
      className="rounded-lg border border-line px-2.5 py-1.5 text-sm text-muted transition hover:text-ink"
    >
      {isDark ? '☾' : '☀'}
    </button>
  )
}
