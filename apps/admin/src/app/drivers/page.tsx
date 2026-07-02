'use client'

import { useEffect, useState } from 'react'
import { AdminShell } from '../../components/AdminShell'
import { apiRequest } from '../../lib/api'
import type { PendingDriver } from '../../types/admin'

type PendingDriversResponse = {
  drivers: PendingDriver[]
}

type ServiceTier = 'basic' | 'economy' | 'premium'

const SERVICE_TIERS: ServiceTier[] = ['basic', 'economy', 'premium']

export default function DriversPage(): React.JSX.Element {
  const [drivers, setDrivers] = useState<PendingDriver[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [selectedTiers, setSelectedTiers] = useState<Record<string, ServiceTier>>({})

  const loadDrivers = async (): Promise<void> => {
    const response = await apiRequest<PendingDriversResponse>('/admin/drivers/pending')
    setDrivers(response.drivers)
  }

  useEffect(() => {
    void loadDrivers().catch((loadError: unknown) => {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load drivers')
    })
  }, [])

  const approveDriver = async (driverId: string): Promise<void> => {
    const serviceTier = selectedTiers[driverId] ?? 'basic'

    try {
      setLoadingId(driverId)
      await apiRequest(`/admin/drivers/${driverId}/approve`, {
        method: 'POST',
        body: JSON.stringify({ serviceTier }),
      })
      setDrivers((current) => current.filter((driver) => driver.id !== driverId))
    } catch (approveError) {
      setError(approveError instanceof Error ? approveError.message : 'Failed to approve driver')
    } finally {
      setLoadingId(null)
    }
  }

  return (
    <AdminShell title="Pending drivers">
      {error ? <p className="mb-4 text-red-400">{error}</p> : null}

      {drivers.length === 0 ? (
        <p className="text-slate-400">No pending driver approvals</p>
      ) : (
        <div className="space-y-4">
          {drivers.map((driver) => (
            <div
              key={driver.id}
              className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900 p-5 md:flex-row md:items-center md:justify-between"
            >
              <div>
                <p className="text-lg font-semibold">{driver.name ?? 'Unnamed driver'}</p>
                <p className="text-sm text-slate-400">{driver.phone}</p>
                <p className="mt-2 text-sm">
                  {driver.vehicleType} · {driver.plateNumber}
                </p>
                {driver.vehicleMake || driver.vehicleModel || driver.vehicleColor ? (
                  <p className="text-sm text-slate-400">
                    {[driver.vehicleMake, driver.vehicleModel, driver.vehicleColor]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                ) : null}
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <select
                  className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
                  value={selectedTiers[driver.id] ?? 'basic'}
                  onChange={(event) => {
                    setSelectedTiers((current) => ({
                      ...current,
                      [driver.id]: event.target.value as ServiceTier,
                    }))
                  }}
                >
                  {SERVICE_TIERS.map((tier) => (
                    <option key={tier} value={tier}>
                      {tier}
                    </option>
                  ))}
                </select>
                <button
                type="button"
                className="rounded-xl bg-emerald-600 px-4 py-3 font-semibold hover:bg-emerald-500 disabled:opacity-50"
                disabled={loadingId === driver.id}
                onClick={() => { void approveDriver(driver.id) }}
              >
                {loadingId === driver.id ? 'Approving...' : 'Approve'}
              </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminShell>
  )
}
