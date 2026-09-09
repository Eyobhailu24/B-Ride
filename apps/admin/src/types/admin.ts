export type AdminStats = {
  activeTrips: number
  onlineDrivers: number
  tripsToday: number
  revenueTodayEtb: number
}

export type PendingDriver = {
  id: string
  userId: string
  vehicleType: 'bajaj' | 'taxi' | 'car'
  plateNumber: string
  vehicleMake: string | null
  vehicleModel: string | null
  vehicleColor: string | null
  serviceTier: 'basic' | 'economy' | 'premium' | null
  isOnline: boolean
  isApproved: boolean
  rating: number
  name: string | null
  phone: string
}

export type AuthUser = {
  id: string
  phone: string
  name: string | null
  role: 'rider' | 'driver' | 'admin'
}

export type AuthResponse = {
  accessToken: string
  refreshToken: string
  user: AuthUser
}

export type FareConfig = {
  baseFare: number
  perKm: number
  minFare: number
  surgeMultiplier: number
  tierMultipliers: {
    basic: number
    economy: number
    premium: number
  }
}
