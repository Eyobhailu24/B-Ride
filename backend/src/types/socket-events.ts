export type DriverLocation = {
  lat: number
  lng: number
  bearing: number
  updatedAt: string
}

export type TripAcceptedPayload = {
  driverId: string
  driverName: string | null
  vehicleType: string
  serviceTier: string
  plate: string
  lat: number
  lng: number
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
