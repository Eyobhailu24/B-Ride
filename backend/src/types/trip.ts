import type { RouteGeometry } from '../services/osrm.js'
import type { ServiceTier } from './service-tier.js'

export type TripStatus =
  | 'requested'
  | 'accepted'
  | 'driver_arrived'
  | 'in_progress'
  | 'completed'
  | 'cancelled'

export type Trip = {
  id: string
  riderId: string
  driverId: string | null
  status: TripStatus
  serviceTier: ServiceTier
  pickupLat: number
  pickupLng: number
  pickupAddress: string | null
  dropLat: number
  dropLng: number
  dropAddress: string | null
  distanceKm: number | null
  durationMin: number | null
  fare: number | null
  routePolyline: RouteGeometry | null
  paymentMethod: 'cash' | 'telebirr' | 'card'
  paymentStatus: 'pending' | 'paid'
  createdAt: string
  completedAt: string | null
}

export type TripRequestedPayload = {
  trip: Trip
  polyline: RouteGeometry
  expiresAt: string
  offerSeconds: number
}
