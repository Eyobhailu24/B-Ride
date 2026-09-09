'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { AppShell } from '../../components/AppShell'
import {
  Badge,
  Button,
  EmptyState,
  ErrorNotice,
  Select,
  Skeleton,
  Table,
} from '../../components/ui'
import { loadTrips } from '../../lib/auth'
import type { Trip, TripStatus } from '../../types/trip'

const STATUS_TONE: Record<TripStatus, 'neutral' | 'success' | 'warning' | 'danger' | 'info'> = {
  requested: 'warning',
  accepted: 'info',
  driver_arrived: 'info',
  in_progress: 'info',
  completed: 'success',
  cancelled: 'danger',
}

type StatusFilter = TripStatus | 'all'

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All statuses' },
  { value: 'requested', label: 'Requested' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'driver_arrived', label: 'Driver arrived' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
]

export default function TripsPage(): React.JSX.Element {
  const [trips, setTrips] = useState<Trip[]>([])
  const [status, setStatus] = useState<StatusFilter>('all')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async (): Promise<void> => {
    try {
      setTrips(await loadTrips(50))
      setError(null)
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load trips')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    void (async (): Promise<void> => {
      try {
        const next = await loadTrips(50)

        if (cancelled) {
          return
        }

        setTrips(next)
        setError(null)
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : 'Failed to load trips')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    })()

    return () => { cancelled = true }
  }, [])

  // Filtering client-side: GET /trips takes only limit and offset.
  const visible = useMemo(
    () => (status === 'all' ? trips : trips.filter((trip) => trip.status === status)),
    [status, trips],
  )

  return (
    <AppShell
      title="Trips"
      description="Most recent 50 trips"
      actions={
        <Button
          label="Refresh"
          variant="outline"
          size="sm"
          onClick={() => {
            setError(null)
            setLoading(true)
            void load()
          }}
        />
      }
    >
      <ErrorNotice message={error} />

      <div className="mb-4 max-w-xs">
        <Select value={status} onChange={setStatus} options={FILTERS} />
      </div>

      {loading ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : null}

      {!loading && visible.length === 0 ? (
        <EmptyState
          title="No trips to show"
          description={status === 'all' ? 'Trips will appear here once riders book.' : 'Try a different status filter.'}
        />
      ) : null}

      {!loading && visible.length > 0 ? (
        <Table headers={['Status', 'Route', 'Distance', 'Fare', 'Payment', 'Created']}>
          {visible.map((trip) => (
            <tr key={trip.id} className="border-b border-line last:border-0">
              <td className="px-4 py-3">
                <Badge label={trip.status.replace(/_/g, ' ')} tone={STATUS_TONE[trip.status]} />
              </td>
              <td className="max-w-[260px] px-4 py-3">
                <p className="truncate">
                  {trip.pickupAddress ?? `${trip.pickupLat.toFixed(4)}, ${trip.pickupLng.toFixed(4)}`}
                </p>
                <p className="truncate text-muted">
                  → {trip.dropAddress ?? `${trip.dropLat.toFixed(4)}, ${trip.dropLng.toFixed(4)}`}
                </p>
              </td>
              <td className="px-4 py-3 text-muted">
                {trip.distanceKm === null ? '—' : `${trip.distanceKm.toFixed(1)} km`}
              </td>
              <td className="px-4 py-3 font-semibold">
                {trip.fare === null ? '—' : `${trip.fare} ETB`}
              </td>
              <td className="px-4 py-3">
                <span className="capitalize text-muted">{trip.paymentMethod}</span>
                {trip.paymentStatus === 'paid' ? (
                  <Badge label="paid" tone="success" />
                ) : null}
              </td>
              <td className="px-4 py-3 text-muted">
                {new Date(trip.createdAt).toLocaleString()}
              </td>
            </tr>
          ))}
        </Table>
      ) : null}
    </AppShell>
  )
}
