import type { ServiceTier } from './service-tier.js'

export type VehicleType = 'bajaj' | 'taxi' | 'car'

export type DriverProfile = {
  id: string
  userId: string
  vehicleType: VehicleType
  plateNumber: string
  vehicleMake: string | null
  vehicleModel: string | null
  vehicleColor: string | null
  serviceTier: ServiceTier | null
  isOnline: boolean
  isApproved: boolean
  rating: number
}

export type DriverProfileWithName = DriverProfile & {
  name: string | null
}

export type NearbyDriver = {
  driverId: string
  lat: number
  lng: number
  bearing: number
  serviceTier: ServiceTier
  vehicleType: VehicleType
  rating: number
}
