import { create } from 'zustand'
import type { RouteGeometry, Trip } from '../types/trip'

type BookingState = {
  pickupLat: number
  pickupLng: number
  pickupAddress: string | null
  dropLat: number
  dropLng: number
  dropAddress: string | null
  serviceTier: Trip['serviceTier']
  paymentMethod: Trip['paymentMethod']
  routePolyline: RouteGeometry | null

  setBooking: (input: {
    pickupLat: number
    pickupLng: number
    pickupAddress?: string | null
    dropLat: number
    dropLng: number
    dropAddress?: string | null
    serviceTier: Trip['serviceTier']
    paymentMethod: Trip['paymentMethod']
    routePolyline?: RouteGeometry | null
  }) => void

  setServiceTier: (serviceTier: Trip['serviceTier']) => void
  setPaymentMethod: (paymentMethod: Trip['paymentMethod']) => void
  setRoutePolyline: (routePolyline: RouteGeometry | null) => void
  clearBooking: () => void
}

export const useBookingStore = create<BookingState>((set) => ({
  pickupLat: 8.7522,
  pickupLng: 38.9784,
  pickupAddress: null,
  dropLat: 8.7622,
  dropLng: 38.9884,
  dropAddress: null,
  serviceTier: 'basic',
  paymentMethod: 'cash',
  routePolyline: null,

  setBooking: (input) => set({
    pickupLat: input.pickupLat,
    pickupLng: input.pickupLng,
    pickupAddress: input.pickupAddress ?? null,
    dropLat: input.dropLat,
    dropLng: input.dropLng,
    dropAddress: input.dropAddress ?? null,
    serviceTier: input.serviceTier,
    paymentMethod: input.paymentMethod,
    routePolyline: input.routePolyline ?? null,
  }),

  setServiceTier: (serviceTier) => set({ serviceTier }),
  setPaymentMethod: (paymentMethod) => set({ paymentMethod }),
  setRoutePolyline: (routePolyline) => set({ routePolyline }),
  clearBooking: () => set({
    pickupLat: 8.7522,
    pickupLng: 38.9784,
    pickupAddress: null,
    dropLat: 8.7622,
    dropLng: 38.9884,
    dropAddress: null,
    serviceTier: 'basic',
    paymentMethod: 'cash',
    routePolyline: null,
  }),
}))

