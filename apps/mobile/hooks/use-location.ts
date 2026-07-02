import * as Location from 'expo-location'
import { useCallback, useEffect, useRef, useState } from 'react'
import { emitLocationUpdate } from '../lib/socket'
import { LOCATION_UPDATE_INTERVAL_MS } from '../lib/constants'
import { useAuthStore } from '../store/auth-store'

type LocationState = {
  lat: number | null
  lng: number | null
  bearing: number
  error: string | null
  permissionGranted: boolean
}

export function useLocationTracking(enabled: boolean): LocationState {
  const user = useAuthStore((state) => state.user)
  const [state, setState] = useState<LocationState>({
    lat: null,
    lng: null,
    bearing: 0,
    error: null,
    permissionGranted: false,
  })
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const requestPermission = useCallback(async (): Promise<boolean> => {
    const { status: foregroundStatus } = await Location.requestForegroundPermissionsAsync()

    if (foregroundStatus !== 'granted') {
      setState((current) => ({
        ...current,
        error: 'Location permission denied',
        permissionGranted: false,
      }))
      return false
    }

    await Location.requestBackgroundPermissionsAsync()
    setState((current) => ({ ...current, permissionGranted: true, error: null }))
    return true
  }, [])

  useEffect(() => {
    if (!enabled || !user || user.role !== 'driver') {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
      return
    }

    let cancelled = false

    const startTracking = async (): Promise<void> => {
      const granted = await requestPermission()

      if (!granted || cancelled) {
        return
      }

      const tick = async (): Promise<void> => {
        try {
          const location = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.High,
          })

          const lat = location.coords.latitude
          const lng = location.coords.longitude
          const bearing = location.coords.heading ?? 0

          setState({
            lat,
            lng,
            bearing,
            error: null,
            permissionGranted: true,
          })

          emitLocationUpdate(user.id, lat, lng, bearing)
        } catch (error) {
          console.error('[use-location]', error)
          setState((current) => ({
            ...current,
            error: 'Failed to get location',
          }))
        }
      }

      await tick()
      intervalRef.current = setInterval(() => {
        void tick()
      }, LOCATION_UPDATE_INTERVAL_MS)
    }

    void startTracking()

    return () => {
      cancelled = true
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [enabled, requestPermission, user])

  return state
}

export async function getCurrentCoordinates(): Promise<{ lat: number; lng: number } | null> {
  const { status } = await Location.requestForegroundPermissionsAsync()

  if (status !== 'granted') {
    return null
  }

  const location = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  })

  return {
    lat: location.coords.latitude,
    lng: location.coords.longitude,
  }
}
