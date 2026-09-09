'use client'

import { useEffect, useState } from 'react'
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
import { approveDriver, loadPendingDrivers } from '../../lib/auth'
import type { PendingDriver } from '../../types/admin'

type ServiceTier = 'basic' | 'economy' | 'premium'

const TIER_OPTIONS: { value: ServiceTier; label: string }[] = [
  { value: 'basic', label: 'Basic' },
  { value: 'economy', label: 'Economy' },
  { value: 'premium', label: 'Premium' },
]

export default function DriversPage(): React.JSX.Element {
  const [drivers, setDrivers] = useState<PendingDriver[]>([])
  const [tiers, setTiers] = useState<Record<string, ServiceTier>>({})
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [approvingId, setApprovingId] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    void (async (): Promise<void> => {
      try {
        const next = await loadPendingDrivers()

        if (cancelled) {
          return
        }

        setDrivers(next)
        setError(null)
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : 'Failed to load drivers')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    })()

    return () => { cancelled = true }
  }, [])

  const handleApprove = async (driver: PendingDriver): Promise<void> => {
    setError(null)
    setNotice(null)
    setApprovingId(driver.id)

    try {
      // The route takes the driver_profiles id, not the user id.
      await approveDriver(driver.id, tiers[driver.id] ?? 'basic')
      setDrivers((current) => current.filter((item) => item.id !== driver.id))
      setNotice(`Approved ${driver.name ?? driver.phone}`)
    } catch (approveError) {
      setError(approveError instanceof Error ? approveError.message : 'Failed to approve driver')
    } finally {
      setApprovingId(null)
    }
  }

  return (
    <AppShell title="Drivers" description="Pending vehicle approvals">
      <ErrorNotice message={error} />

      {notice ? (
        <div className="mb-4 rounded-xl bg-brand-soft px-4 py-3 text-sm text-brand">
          {notice}
        </div>
      ) : null}

      {loading ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : null}

      {!loading && drivers.length === 0 ? (
        <EmptyState
          title="No drivers awaiting approval"
          description="New vehicle registrations will appear here."
        />
      ) : null}

      {!loading && drivers.length > 0 ? (
        <Table headers={['Driver', 'Vehicle', 'Plate', 'Tier', '']}>
          {drivers.map((driver) => (
            <tr key={driver.id} className="border-b border-line last:border-0">
              <td className="px-4 py-3">
                <p className="font-semibold">{driver.name ?? 'Unnamed'}</p>
                <p className="text-muted">{driver.phone.replace('+251', '0')}</p>
              </td>
              <td className="px-4 py-3">
                <Badge label={driver.vehicleType} />
                <p className="mt-1 text-muted">
                  {[driver.vehicleMake, driver.vehicleModel, driver.vehicleColor]
                    .filter(Boolean)
                    .join(' · ') || '—'}
                </p>
              </td>
              <td className="px-4 py-3 font-mono">{driver.plateNumber}</td>
              <td className="px-4 py-3">
                <Select
                  value={tiers[driver.id] ?? 'basic'}
                  onChange={(value) => {
                    setTiers((current) => ({ ...current, [driver.id]: value }))
                  }}
                  options={TIER_OPTIONS}
                />
              </td>
              <td className="px-4 py-3 text-right">
                <Button
                  label="Approve"
                  size="sm"
                  loading={approvingId === driver.id}
                  onClick={() => { void handleApprove(driver) }}
                />
              </td>
            </tr>
          ))}
        </Table>
      ) : null}
    </AppShell>
  )
}
