import { and, eq, inArray, isNotNull } from 'drizzle-orm'
import { db } from '../db/index.js'
import { driverProfiles } from '../db/schema.js'
import {
  DRIVER_LOC_KEY_PREFIX,
  DRIVER_MATCH_RADIUS_KM,
  DRIVER_ONLINE_KEY,
  DRIVER_VISIBILITY_RADIUS_KM,
  TRIP_ACTIVE_KEY_PREFIX,
} from '../lib/constants.js'
import { redis } from '../lib/redis.js'
import type { NearbyDriver } from '../types/driver.js'
import type { ServiceTier } from '../types/service-tier.js'
import type { DriverLocation } from '../types/socket-events.js'

function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (value: number): number => (value * Math.PI) / 180
  const earthRadiusKm = 6371
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2

  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

async function getDriverLocation(driverId: string): Promise<DriverLocation | null> {
  const raw = await redis.get(`${DRIVER_LOC_KEY_PREFIX}${driverId}`)

  if (!raw) {
    return null
  }

  try {
    return JSON.parse(raw) as DriverLocation
  } catch {
    return null
  }
}

async function isDriverAvailable(driverId: string): Promise<boolean> {
  const activeTrip = await redis.get(`${TRIP_ACTIVE_KEY_PREFIX}${driverId}`)
  return activeTrip === null
}

async function getEligibleProfiles(serviceTier: ServiceTier) {
  const onlineIds = await redis.smembers(DRIVER_ONLINE_KEY)

  if (onlineIds.length === 0) {
    return []
  }

  return db
    .select({
      userId: driverProfiles.userId,
      vehicleType: driverProfiles.vehicleType,
      serviceTier: driverProfiles.serviceTier,
      rating: driverProfiles.rating,
    })
    .from(driverProfiles)
    .where(and(
      inArray(driverProfiles.userId, onlineIds),
      eq(driverProfiles.isApproved, true),
      eq(driverProfiles.isOnline, true),
      eq(driverProfiles.serviceTier, serviceTier),
      isNotNull(driverProfiles.serviceTier),
    ))
}

export async function findNearestDriver(
  pickup: { lat: number; lng: number },
  serviceTier: ServiceTier,
  excludeDriverIds: string[] = [],
  maxRadiusKm = DRIVER_MATCH_RADIUS_KM,
): Promise<string | null> {
  const profiles = await getEligibleProfiles(serviceTier)
  const eligibleIds = profiles.filter((profile) => !excludeDriverIds.includes(profile.userId))

  let nearestDriverId: string | null = null
  let nearestDistance = Number.POSITIVE_INFINITY

  for (const profile of eligibleIds) {
    const available = await isDriverAvailable(profile.userId)

    if (!available) {
      continue
    }

    const location = await getDriverLocation(profile.userId)

    if (!location) {
      continue
    }

    const distance = haversineKm(
      pickup.lat,
      pickup.lng,
      location.lat,
      location.lng,
    )

    if (distance > maxRadiusKm) {
      continue
    }

    if (distance < nearestDistance) {
      nearestDistance = distance
      nearestDriverId = profile.userId
    }
  }

  return nearestDriverId
}

export async function findNearbyDrivers(
  center: { lat: number; lng: number },
  serviceTier?: ServiceTier,
  maxRadiusKm = DRIVER_VISIBILITY_RADIUS_KM,
): Promise<NearbyDriver[]> {
  const onlineIds = await redis.smembers(DRIVER_ONLINE_KEY)

  if (onlineIds.length === 0) {
    return []
  }

  const conditions = [
    inArray(driverProfiles.userId, onlineIds),
    eq(driverProfiles.isApproved, true),
    eq(driverProfiles.isOnline, true),
    isNotNull(driverProfiles.serviceTier),
  ]

  if (serviceTier) {
    conditions.push(eq(driverProfiles.serviceTier, serviceTier))
  }

  const profiles = await db
    .select({
      userId: driverProfiles.userId,
      vehicleType: driverProfiles.vehicleType,
      serviceTier: driverProfiles.serviceTier,
      rating: driverProfiles.rating,
    })
    .from(driverProfiles)
    .where(and(...conditions))

  const nearby: NearbyDriver[] = []

  for (const profile of profiles) {
    if (!profile.serviceTier) {
      continue
    }

    const available = await isDriverAvailable(profile.userId)

    if (!available) {
      continue
    }

    const location = await getDriverLocation(profile.userId)

    if (!location) {
      continue
    }

    const distance = haversineKm(
      center.lat,
      center.lng,
      location.lat,
      location.lng,
    )

    if (distance > maxRadiusKm) {
      continue
    }

    nearby.push({
      driverId: profile.userId,
      lat: location.lat,
      lng: location.lng,
      bearing: location.bearing,
      serviceTier: profile.serviceTier as ServiceTier,
      vehicleType: profile.vehicleType as NearbyDriver['vehicleType'],
      rating: Number(profile.rating ?? '5.0'),
    })
  }

  return nearby
}

export async function getDriverLocationOrDefault(
  driverId: string,
  fallback: { lat: number; lng: number },
): Promise<DriverLocation> {
  const location = await getDriverLocation(driverId)

  if (location) {
    return location
  }

  return {
    lat: fallback.lat,
    lng: fallback.lng,
    bearing: 0,
    updatedAt: new Date().toISOString(),
  }
}
