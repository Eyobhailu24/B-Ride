import { useEffect, useMemo, useState } from 'react'
import { apiRequest } from '../lib/api'
import type { Trip } from '../types/trip'
import { useI18n } from './use-i18n'

type NearbyDriver = {
  driverId: string
  lat: number
  lng: number
  bearing: number
  serviceTier: Trip['serviceTier']
  vehicleType: 'bajaj' | 'taxi' | 'car'
  rating: number
}

type NearbyDriversResponse = {
  drivers: NearbyDriver[]
}

export function useNearbyDrivers(
  center: { lat: number; lng: number } | null,
  serviceTier: Trip['serviceTier'],
  enabled: boolean,
): {
  drivers: NearbyDriver[]
  error: string | null
  isLoading: boolean
  refresh: () => Promise<void>
} {
  const [drivers, setDrivers] = useState<NearbyDriver[]>([])
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const { t } = useI18n()

  const baseParams = useMemo(() => {
    if (!center) return null
    return {
      lat: center.lat.toFixed(6),
      lng: center.lng.toFixed(6),
      serviceTier,
    }
  }, [center, serviceTier])

  const refresh = async (): Promise<void> => {
    if (!enabled || !baseParams) return
    setIsLoading(true)
    setError(null)

    try {
      const response = await apiRequest<NearbyDriversResponse>(
        `/drivers/nearby?lat=${baseParams.lat}&lng=${baseParams.lng}&serviceTier=${encodeURIComponent(serviceTier)}`,
      )
      setDrivers(response.drivers)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('failedToLoadNearbyDrivers'))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (!enabled) {
      setDrivers([])
      return
    }

    void refresh()

    const interval = setInterval(() => {
      void refresh()
    }, 8000)

    return () => clearInterval(interval)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, baseParams?.lat, baseParams?.lng, serviceTier])

  return { drivers, error, isLoading, refresh }
}

