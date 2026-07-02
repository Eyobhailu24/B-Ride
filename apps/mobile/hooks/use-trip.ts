import { router } from 'expo-router'
import * as Linking from 'expo-linking'
import { useCallback } from 'react'
import { apiRequest } from '../lib/api'
import {
  emitTripCancel,
  joinTripRoom,
} from '../lib/socket'
import { useTripStore } from '../store/trip-store'
import type { Trip } from '../types/trip'

type CreateTripInput = {
  pickupLat: number
  pickupLng: number
  pickupAddress?: string
  dropLat: number
  dropLng: number
  dropAddress?: string
  paymentMethod?: 'cash' | 'telebirr' | 'card'
  serviceTier: Trip['serviceTier']
}

type TripsResponse = {
  trips: Trip[]
}

type PaymentInitResponse = {
  checkoutUrl: string
  txRef: string
}

export function useTrip(): {
  activeTrip: Trip | null
  incomingTrip: Trip | null
  requestTrip: (input: CreateTripInput) => Promise<Trip>
  cancelTrip: (tripId: string, reason: string, cancelledBy: 'rider' | 'driver') => Promise<void>
  loadHistory: () => Promise<Trip[]>
  initPayment: (tripId: string) => Promise<void>
} {
  const activeTrip = useTripStore((state) => state.activeTrip)
  const incomingTrip = useTripStore((state) => state.incomingTrip)
  const setActiveTrip = useTripStore((state) => state.setActiveTrip)
  const clearTripState = useTripStore((state) => state.clearTripState)

  const requestTrip = useCallback(async (input: CreateTripInput): Promise<Trip> => {
    const trip = await apiRequest<Trip>('/trips', {
      method: 'POST',
      body: JSON.stringify(input),
    })

    setActiveTrip(trip)
    joinTripRoom(trip.id)

    return trip
  }, [setActiveTrip])

  const cancelTrip = useCallback(async (
    tripId: string,
    reason: string,
    cancelledBy: 'rider' | 'driver',
  ): Promise<void> => {
    await apiRequest<Trip>(`/trips/${tripId}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    })

    emitTripCancel(tripId, cancelledBy, reason)
    clearTripState()
  }, [clearTripState])

  const loadHistory = useCallback(async (): Promise<Trip[]> => {
    const response = await apiRequest<TripsResponse>('/trips?limit=20&offset=0')
    return response.trips
  }, [])

  const initPayment = useCallback(async (tripId: string): Promise<void> => {
    const response = await apiRequest<PaymentInitResponse>('/payments/init', {
      method: 'POST',
      body: JSON.stringify({ tripId }),
    })

    await Linking.openURL(response.checkoutUrl)
  }, [])

  return {
    activeTrip,
    incomingTrip,
    requestTrip,
    cancelTrip,
    loadHistory,
    initPayment,
  }
}
