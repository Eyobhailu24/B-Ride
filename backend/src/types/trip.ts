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
  pickupLat: number
  pickupLng: number
  pickupAddress: string | null
  dropLat: number
  dropLng: number
  dropAddress: string | null
  distanceKm: number | null
  durationMin: number | null
  fare: number | null
  paymentMethod: 'cash' | 'telebirr' | 'card'
  paymentStatus: 'pending' | 'paid'
  createdAt: string
  completedAt: string | null
}
