'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { ThemeToggle } from './ThemeToggle'
import { useAdminAuth } from '../lib/auth'
import { cn } from '../lib/cn'

const NAV = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/drivers', label: 'Drivers' },
  { href: '/trips', label: 'Trips' },
  { href: '/pricing', label: 'Pricing' },
]

/** Redirects to /login when no session is present. */
function AuthGuard({ children }: { children: React.ReactNode }): React.JSX.Element {
  const router = useRouter()
  const { user, isAuthReady } = useAdminAuth()

  useEffect(() => {
    if (isAuthReady && !user) {
      router.replace('/login')
    }
  }, [isAuthReady, user, router])

  if (!isAuthReady || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <span className="h-6 w-6 animate-spin rounded-full border-2 border-ink border-t-transparent" />
      </div>
    )
  }

  return <>{children}</>
}

export function AppShell({
  title,
  description,
  actions,
  children,
}: {
  title: string
  description?: string
  actions?: React.ReactNode
  children: React.ReactNode
}): React.JSX.Element {
  const pathname = usePathname()
  const { user, logout } = useAdminAuth()

  return (
    <AuthGuard>
      <div className="flex min-h-screen">
        <aside className="hidden w-60 shrink-0 border-r border-line bg-surface p-4 md:block">
          <div className="flex items-center gap-2 px-2 py-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink text-sm font-black text-surface">
              B
            </span>
            <span className="text-sm font-bold">Bishoftu Ride</span>
          </div>

          <nav className="mt-4 flex flex-col gap-1">
            {NAV.map((item) => {
              const isActive = pathname === item.href

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'rounded-lg px-3 py-2 text-sm font-medium transition',
                    isActive
                      ? 'bg-surface-muted text-ink'
                      : 'text-muted hover:bg-surface-muted hover:text-ink',
                  )}
                >
                  {item.label}
                </Link>
              )
            })}
          </nav>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-center justify-between gap-4 border-b border-line bg-surface px-6 py-4">
            <div className="min-w-0">
              <h1 className="truncate text-lg font-bold">{title}</h1>
              {description ? (
                <p className="truncate text-sm text-muted">{description}</p>
              ) : null}
            </div>

            <div className="flex items-center gap-3">
              {actions}
              <ThemeToggle />
              <span className="hidden text-sm text-muted sm:inline">
                {user?.name ?? user?.phone}
              </span>
              <button
                type="button"
                onClick={logout}
                className="rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-muted transition hover:text-ink"
              >
                Log out
              </button>
            </div>
          </header>

          {/* Mobile nav: the sidebar is hidden below md. */}
          <nav className="flex gap-1 overflow-x-auto border-b border-line bg-surface px-4 py-2 md:hidden">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium',
                  pathname === item.href
                    ? 'bg-surface-muted text-ink'
                    : 'text-muted',
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <main className="flex-1 p-6">{children}</main>
        </div>
      </div>
    </AuthGuard>
  )
}
