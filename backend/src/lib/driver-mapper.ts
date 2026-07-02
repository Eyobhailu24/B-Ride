import type { driverProfiles } from '../db/schema.js'
import type { DriverProfile } from '../types/driver.js'
import type { ServiceTier } from '../types/service-tier.js'

type DriverProfileRow = typeof driverProfiles.$inferSelect

export function mapDriverProfileRow(row: DriverProfileRow): DriverProfile {
  return {
    id: row.id,
    userId: row.userId,
    vehicleType: row.vehicleType as DriverProfile['vehicleType'],
    plateNumber: row.plateNumber,
    vehicleMake: row.vehicleMake ?? null,
    vehicleModel: row.vehicleModel ?? null,
    vehicleColor: row.vehicleColor ?? null,
    serviceTier: (row.serviceTier as ServiceTier | null) ?? null,
    isOnline: row.isOnline ?? false,
    isApproved: row.isApproved ?? false,
    rating: Number(row.rating ?? '5.0'),
  }
}
