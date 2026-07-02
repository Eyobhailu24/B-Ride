import { io, type Socket } from 'socket.io-client'
import { getAuthToken } from './auth'
import { WS_URL } from './constants'
import { useTripStore } from '../store/trip-store'
import type {
  DriverMovedPayload,
  TripAcceptedPayload,
  TripCancelledPayload,
  TripNoDriversPayload,
  TripOfferExpiredPayload,
  TripRequestedPayload,
  TripStatusPayload,
} from '../types/socket-events'
import type { Trip } from '../types/trip'

let socket: Socket | null = null

function bindSocketEvents(activeSocket: Socket): void {
  const store = useTripStore.getState()

  activeSocket.on('connect', () => {
    store.setSocketConnected(true)
  })

  activeSocket.on('disconnect', () => {
    store.setSocketConnected(false)
  })

  activeSocket.on('trip:requested', (payload: TripRequestedPayload) => {
    useTripStore.getState().setIncomingTrip(payload.trip)
    useTripStore.getState().setIncomingOffer({
      polyline: payload.polyline,
      expiresAt: payload.expiresAt,
      offerSeconds: payload.offerSeconds,
    })
  })

  activeSocket.on('trip:offer:expired', (payload: TripOfferExpiredPayload) => {
    const currentTrip = useTripStore.getState().incomingTrip

    if (currentTrip?.id !== payload.tripId) {
      return
    }

    useTripStore.getState().setIncomingTrip(null)
    useTripStore.getState().clearIncomingOffer()
  })

  activeSocket.on('trip:accepted', (payload: TripAcceptedPayload) => {
    const current = useTripStore.getState()
    current.setDriverInfo(payload)
    current.setDriverLocation({ lat: payload.lat, lng: payload.lng, bearing: 0 })
    current.setNoDriversMessage(null)

    if (current.activeTrip) {
      useTripStore.getState().setActiveTrip({
        ...current.activeTrip,
        status: 'accepted',
        driverId: payload.driverId,
      })
    }
  })

  activeSocket.on('driver:moved', (payload: DriverMovedPayload) => {
    useTripStore.getState().setDriverLocation(payload)
  })

  activeSocket.on('trip:status', (payload: TripStatusPayload) => {
    useTripStore.getState().updateTripStatus(payload.status as Trip['status'])
  })

  activeSocket.on('trip:cancelled', (_payload: TripCancelledPayload) => {
    useTripStore.getState().clearTripState()
  })

  activeSocket.on('trip:no_drivers', (payload: TripNoDriversPayload) => {
    const activeTrip = useTripStore.getState().activeTrip

    if (activeTrip?.id === payload.tripId) {
      useTripStore.getState().setNoDriversMessage(payload.message)
    }
  })
}

export async function connectSocket(): Promise<Socket | null> {
  const token = await getAuthToken()

  if (!token) {
    return null
  }

  if (socket?.connected) {
    return socket
  }

  socket?.disconnect()
  socket = io(WS_URL, {
    auth: { token },
    transports: ['websocket'],
    reconnection: true,
    reconnectionDelay: 2000,
  })

  bindSocketEvents(socket)

  return socket
}

export function disconnectSocket(): void {
  socket?.disconnect()
  socket = null
  useTripStore.getState().setSocketConnected(false)
}

export function getSocket(): Socket | null {
  return socket
}

export function joinTripRoom(tripId: string): void {
  socket?.emit('trip:join', { tripId })
}

export function emitTripAccept(tripId: string, driverId: string): void {
  socket?.emit('trip:accept', { tripId, driverId })
}

export function emitTripReject(tripId: string, driverId: string): void {
  socket?.emit('trip:reject', { tripId, driverId })
}

export function emitTripArrived(tripId: string): void {
  socket?.emit('trip:arrived', { tripId })
}

export function emitTripStart(tripId: string): void {
  socket?.emit('trip:start', { tripId })
}

export function emitTripComplete(tripId: string): void {
  socket?.emit('trip:complete', { tripId })
}

export function emitTripCancel(
  tripId: string,
  cancelledBy: 'rider' | 'driver',
  reason: string,
): void {
  socket?.emit('trip:cancel', { tripId, cancelledBy, reason })
}

export function emitLocationUpdate(
  driverId: string,
  lat: number,
  lng: number,
  bearing: number,
): void {
  socket?.emit('location:update', { driverId, lat, lng, bearing })
}
