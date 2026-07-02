export type TripAcceptedPayload = {
  driverId: string
  driverName: string | null
  vehicleType: string
  serviceTier: 'basic' | 'economy' | 'premium'
  plate: string
  lat: number
  lng: number
}

export type TripRequestedPayload = {
  trip: import('./trip').Trip
  polyline: import('./trip').RouteGeometry
  expiresAt: string
  offerSeconds: number
}

export type TripOfferExpiredPayload = {
  tripId: string
}

export type DriverMovedPayload = {
  lat: number
  lng: number
  bearing: number
}

export type TripStatusPayload = {
  status: string
}

export type TripCancelledPayload = {
  reason: string
}

export type TripNoDriversPayload = {
  tripId: string
  message: string
}
