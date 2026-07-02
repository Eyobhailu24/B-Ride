import AsyncStorage from '@react-native-async-storage/async-storage'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type {
  DriverMovedPayload,
  TripAcceptedPayload,
} from '../types/socket-events'
import type { RouteGeometry, Trip } from '../types/trip'

type TripState = {
  activeTrip: Trip | null
  incomingTrip: Trip | null
  incomingOffer: {
    polyline: RouteGeometry | null
    expiresAt: string | null
    offerSeconds: number | null
  } | null
  driverInfo: TripAcceptedPayload | null
  driverLocation: DriverMovedPayload | null
  isSocketConnected: boolean
  noDriversMessage: string | null
  setActiveTrip: (trip: Trip | null) => void
  setIncomingTrip: (trip: Trip | null) => void
  setIncomingOffer: (input: {
    polyline: RouteGeometry | null
    expiresAt: string | null
    offerSeconds: number | null
  }) => void
  clearIncomingOffer: () => void
  setDriverInfo: (info: TripAcceptedPayload | null) => void
  setDriverLocation: (location: DriverMovedPayload | null) => void
  setSocketConnected: (connected: boolean) => void
  setNoDriversMessage: (message: string | null) => void
  updateTripStatus: (status: Trip['status']) => void
  clearTripState: () => void
}

export const useTripStore = create<TripState>()(
  persist(
    (set, get) => ({
      activeTrip: null,
      incomingTrip: null,
      incomingOffer: null,
      driverInfo: null,
      driverLocation: null,
      isSocketConnected: false,
      noDriversMessage: null,

      setActiveTrip: (trip) => set({ activeTrip: trip }),
      setIncomingTrip: (trip) => set({ incomingTrip: trip }),
      setIncomingOffer: ({ polyline, expiresAt, offerSeconds }) => set({
        incomingOffer: {
          polyline,
          expiresAt,
          offerSeconds,
        },
      }),
      clearIncomingOffer: () => set({ incomingOffer: null }),
      setDriverInfo: (info) => set({ driverInfo: info }),
      setDriverLocation: (location) => set({ driverLocation: location }),
      setSocketConnected: (connected) => set({ isSocketConnected: connected }),
      setNoDriversMessage: (message) => set({ noDriversMessage: message }),

      updateTripStatus: (status) => {
        const { activeTrip, incomingTrip } = get()

        if (activeTrip) {
          set({ activeTrip: { ...activeTrip, status } })
        }

        if (incomingTrip && status !== 'requested') {
          set({ incomingTrip: null, incomingOffer: null })
        }
      },

      clearTripState: () => set({
        activeTrip: null,
        incomingTrip: null,
        incomingOffer: null,
        driverInfo: null,
        driverLocation: null,
        noDriversMessage: null,
      }),
    }),
    {
      name: 'trip-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        activeTrip: state.activeTrip,
        driverInfo: state.driverInfo,
        driverLocation: state.driverLocation,
      }),
    },
  ),
)
