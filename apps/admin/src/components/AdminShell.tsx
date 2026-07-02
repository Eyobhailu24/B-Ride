'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { useAdminAuth } from '../lib/auth'

export function AdminShell({
  children,
  title,
}: {
  children: React.ReactNode
  title: string
}): React.JSX.Element {
  const router = useRouter()
  const { user, isAuthReady, logout } = useAdminAuth()

  useEffect(() => {
    if (isAuthReady && !user) {
      router.replace('/login')
    }
  }, [isAuthReady, user, router])

  if (!isAuthReady || !user) {
    return <div className="p-8">Loading...</div>
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-800 bg-slate-900">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div>
            <p className="text-sm text-emerald-400">Bishoftu Ride</p>
            <h1 className="text-xl font-semibold">{title}</h1>
          </div>
          <nav className="flex items-center gap-4 text-sm">
            <Link href="/dashboard" className="hover:text-emerald-300">Dashboard</Link>
            <Link href="/drivers" className="hover:text-emerald-300">Pending drivers</Link>
            <button type="button" onClick={logout} className="rounded-lg bg-slate-800 px-3 py-2">
              Log out
            </button>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
    </div>
  )
}
