'use client'

import { useEffect, useState } from 'react'
import { AppShell } from '../../components/AppShell'
import { Badge, Card, ErrorNotice, Skeleton, Table } from '../../components/ui'
import { loadStats, loadTrips } from '../../lib/auth'
import type { AdminStats } from '../../types/admin'
import type { Trip, TripStatus } from '../../types/trip'

const STATUS_TONE: Record<TripStatus, 'neutral' | 'success' | 'warning' | 'danger' | 'info'> = {
  requested: 'warning',
  accepted: 'info',
  driver_arrived: 'info',
  in_progress: 'info',
  completed: 'success',
  cancelled: 'danger',
}

function StatCard({
  label,
  value,
  loading,
}: {
  label: string
  value: string | number
  loading: boolean
}): React.JSX.Element {
  return (
    <Card>
      <p className="text-sm text-muted">{label}</p>
      {loading ? (
        <Skeleton className="mt-2 h-8 w-20" />
      ) : (
        <p className="mt-2 text-3xl font-black">{value}</p>
      )}
    </Card>
  )
}

export default function DashboardPage(): React.JSX.Element {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [trips, setTrips] = useState<Trip[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    void (async (): Promise<void> => {
      try {
        const [nextStats, nextTrips] = await Promise.all([loadStats(), loadTrips(8)])

        if (cancelled) {
          return
        }

        setStats(nextStats)
        setTrips(nextTrips)
        setError(null)
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : 'Failed to load dashboard')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    })()

    return () => { cancelled = true }
  }, [])

  return (
    <AppShell title="Dashboard" description="Live operations overview">
      <ErrorNotice message={error} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active trips" value={stats?.activeTrips ?? 0} loading={loading} />
        <StatCard label="Online drivers" value={stats?.onlineDrivers ?? 0} loading={loading} />
        <StatCard label="Trips today" value={stats?.tripsToday ?? 0} loading={loading} />
        <StatCard
          label="Revenue today (ETB)"
          value={stats ? stats.revenueTodayEtb.toFixed(2) : '0.00'}
          loading={loading}
        />
      </div>

      <section className="mt-8">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
          Recent trips
        </h2>

        {loading ? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : (
          <Table headers={['Status', 'Destination', 'Fare', 'Payment', 'Created']}>
            {trips.map((trip) => (
              <tr key={trip.id} className="border-b border-line last:border-0">
                <td className="px-4 py-3">
                  <Badge
                    label={trip.status.replace(/_/g, ' ')}
                    tone={STATUS_TONE[trip.status]}
                  />
                </td>
                <td className="max-w-[220px] truncate px-4 py-3">
                  {trip.dropAddress ?? `${trip.dropLat.toFixed(4)}, ${trip.dropLng.toFixed(4)}`}
                </td>
                <td className="px-4 py-3 font-semibold">
                  {trip.fare === null ? '—' : `${trip.fare} ETB`}
                </td>
                <td className="px-4 py-3 capitalize text-muted">{trip.paymentMethod}</td>
                <td className="px-4 py-3 text-muted">
                  {new Date(trip.createdAt).toLocaleString()}
                </td>
              </tr>
            ))}
          </Table>
        )}
      </section>
    </AppShell>
  )
}
