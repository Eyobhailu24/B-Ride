'use client'

import { useEffect, useState } from 'react'
import { AdminShell } from '../../components/AdminShell'
import { loadStats } from '../../lib/auth'
import type { AdminStats } from '../../types/admin'

function StatCard({
  label,
  value,
}: {
  label: string
  value: string | number
}): React.JSX.Element {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
      <p className="text-sm text-slate-400">{label}</p>
      <p className="mt-2 text-3xl font-bold text-emerald-400">{value}</p>
    </div>
  )
}

export default function DashboardPage(): React.JSX.Element {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    void loadStats()
      .then(setStats)
      .catch((loadError: unknown) => {
        setError(loadError instanceof Error ? loadError.message : 'Failed to load stats')
      })
  }, [])

  return (
    <AdminShell title="Dashboard">
      {error ? <p className="mb-4 text-red-400">{error}</p> : null}

      {stats ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Active trips" value={stats.activeTrips} />
          <StatCard label="Online drivers" value={stats.onlineDrivers} />
          <StatCard label="Trips today" value={stats.tripsToday} />
          <StatCard label="Revenue today (ETB)" value={stats.revenueTodayEtb} />
        </div>
      ) : (
        <p className="text-slate-400">Loading stats...</p>
      )}
    </AdminShell>
  )
}
