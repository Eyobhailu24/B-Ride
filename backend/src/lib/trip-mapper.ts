import type { trips } from '../db/schema.js'
import type { RouteGeometry } from '../services/osrm.js'
import type { Trip } from '../types/trip.js'

type TripRow = typeof trips.$inferSelect

function toNumber(value: string | null): number | null {
  if (value === null) {
    return null
  }

  return Number(value)
}

function parsePolyline(value: string | null): RouteGeometry | null {
  if (!value) {
    return null
  }

  try {
    return JSON.parse(value) as RouteGeometry
  } catch {
    return null
  }
}

export function mapTripRow(row: TripRow): Trip {
  return {
    id: row.id,
    riderId: row.riderId,
    driverId: row.driverId,
    status: row.status as Trip['status'],
    serviceTier: row.serviceTier as Trip['serviceTier'],
    pickupLat: Number(row.pickupLat),
    pickupLng: Number(row.pickupLng),
    pickupAddress: row.pickupAddress,
    dropLat: Number(row.dropLat),
    dropLng: Number(row.dropLng),
    dropAddress: row.dropAddress,
    distanceKm: toNumber(row.distanceKm),
    durationMin: toNumber(row.durationMin),
    fare: toNumber(row.fare),
    routePolyline: parsePolyline(row.routePolyline),
    paymentMethod: (row.paymentMethod ?? 'cash') as Trip['paymentMethod'],
    paymentStatus: (row.paymentStatus ?? 'pending') as Trip['paymentStatus'],
    createdAt: row.createdAt?.toISOString() ?? new Date().toISOString(),
    completedAt: row.completedAt?.toISOString() ?? null,
  }
}
