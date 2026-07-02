import { and, eq } from 'drizzle-orm'
import { db } from '../db/index.js'
import { driverProfiles, trips, users } from '../db/schema.js'
import {
  CANCELLABLE_TRIP_STATUSES,
  DRIVER_LOC_KEY_PREFIX,
  DRIVER_LOC_TTL_SECONDS,
  TRIP_ACTIVE_KEY_PREFIX,
  TRIP_NO_DRIVERS_NOTIFIED_PREFIX,
  TRIP_REJECTED_KEY_PREFIX,
  TRIP_REJECTED_TTL_SECONDS,
} from '../lib/constants.js'
import { getIo, tripRoom, userRoom } from '../lib/io.js'
import { mapTripRow } from '../lib/trip-mapper.js'
import { redis } from '../lib/redis.js'
import type { RouteGeometry } from './osrm.js'
import type { ServiceTier } from '../types/service-tier.js'
import type { Trip, TripRequestedPayload, TripStatus } from '../types/trip.js'
import type { TripAcceptedPayload } from '../types/socket-events.js'
import { findNearestDriver, getDriverLocationOrDefault } from './matching.js'
import { sendPushToUser } from './fcm.js'
import { clearActiveOffer, getActiveOffer, setActiveOffer } from './trip-offer.js'

type TripRow = typeof trips.$inferSelect

async function getTripById(tripId: string): Promise<TripRow | null> {
  const [trip] = await db
    .select()
    .from(trips)
    .where(eq(trips.id, tripId))
    .limit(1)

  return trip ?? null
}

function emitTripStatus(trip: TripRow, status: TripStatus): void {
  const io = getIo()
  const payload = { status }

  io.to(userRoom(trip.riderId)).emit('trip:status', payload)

  if (trip.driverId) {
    io.to(userRoom(trip.driverId)).emit('trip:status', payload)
  }

  io.to(tripRoom(trip.id)).emit('trip:status', payload)
}

function emitTripCancelled(trip: TripRow, reason: string): void {
  const io = getIo()
  const payload = { reason }

  io.to(userRoom(trip.riderId)).emit('trip:cancelled', payload)

  if (trip.driverId) {
    io.to(userRoom(trip.driverId)).emit('trip:cancelled', payload)
  }

  io.to(tripRoom(trip.id)).emit('trip:cancelled', payload)
}

async function getRejectedDrivers(tripId: string): Promise<string[]> {
  return redis.smembers(`${TRIP_REJECTED_KEY_PREFIX}${tripId}`)
}

async function handleOfferTimeout(tripId: string, driverId: string): Promise<void> {
  await recordDriverRejection(tripId, driverId)
  await dispatchTripOffer(tripId)
}

async function recordDriverRejection(tripId: string, driverId: string): Promise<void> {
  await redis.sadd(`${TRIP_REJECTED_KEY_PREFIX}${tripId}`, driverId)
  await redis.expire(`${TRIP_REJECTED_KEY_PREFIX}${tripId}`, TRIP_REJECTED_TTL_SECONDS)
}

async function notifyNoDriversAvailable(tripId: string, riderId: string): Promise<void> {
  const notifiedKey = `${TRIP_NO_DRIVERS_NOTIFIED_PREFIX}${tripId}`
  const alreadyNotified = await redis.get(notifiedKey)

  if (alreadyNotified) {
    return
  }

  await redis.set(notifiedKey, '1', 'EX', TRIP_REJECTED_TTL_SECONDS)

  getIo().to(userRoom(riderId)).emit('trip:no_drivers', {
    tripId,
    message: 'No drivers available nearby. We will keep searching.',
  })
}

async function clearNoDriversNotification(tripId: string): Promise<void> {
  await redis.del(`${TRIP_NO_DRIVERS_NOTIFIED_PREFIX}${tripId}`)
}

async function dispatchTripOffer(tripId: string): Promise<void> {
  const trip = await getTripById(tripId)

  if (!trip || trip.status !== 'requested') {
    return
  }

  const mapped = mapTripRow(trip)

  if (!mapped.routePolyline) {
    return
  }

  const driverId = await findNearestDriver(
    { lat: mapped.pickupLat, lng: mapped.pickupLng },
    mapped.serviceTier,
    await getRejectedDrivers(tripId),
  )

  if (!driverId) {
    await notifyNoDriversAvailable(tripId, trip.riderId)
    return
  }

  await clearNoDriversNotification(tripId)

  const { expiresAt, offerSeconds } = await setActiveOffer(
    tripId,
    driverId,
    handleOfferTimeout,
  )

  const payload: TripRequestedPayload = {
    trip: mapped,
    polyline: mapped.routePolyline,
    expiresAt,
    offerSeconds,
  }

  getIo().to(userRoom(driverId)).emit('trip:requested', payload)

  void sendPushToUser(
    driverId,
    {
      title: 'New ride request',
      body: `Fare: ${mapped.fare ?? 0} ETB · ${mapped.distanceKm ?? 0} km`,
    },
    { tripId, type: 'trip_requested' },
  )
}

export async function retryWaitingTripOffers(): Promise<void> {
  const waitingTrips = await db
    .select({ id: trips.id })
    .from(trips)
    .where(eq(trips.status, 'requested'))

  for (const row of waitingTrips) {
    const activeOffer = await getActiveOffer(row.id)

    if (!activeOffer) {
      await dispatchTripOffer(row.id)
    }
  }
}

export async function matchTripToDriver(tripId: string): Promise<void> {
  await dispatchTripOffer(tripId)
}

export async function createTripAndMatch(input: {
  riderId: string
  pickupLat: number
  pickupLng: number
  pickupAddress?: string
  dropLat: number
  dropLng: number
  dropAddress?: string
  distanceKm: number
  durationMin: number
  fare: number
  serviceTier: ServiceTier
  routePolyline: RouteGeometry
  paymentMethod?: 'cash' | 'telebirr' | 'card'
}): Promise<Trip> {
  const [trip] = await db
    .insert(trips)
    .values({
      riderId: input.riderId,
      pickupLat: input.pickupLat.toString(),
      pickupLng: input.pickupLng.toString(),
      pickupAddress: input.pickupAddress ?? null,
      dropLat: input.dropLat.toString(),
      dropLng: input.dropLng.toString(),
      dropAddress: input.dropAddress ?? null,
      distanceKm: input.distanceKm.toFixed(2),
      durationMin: input.durationMin.toFixed(2),
      fare: input.fare.toFixed(2),
      serviceTier: input.serviceTier,
      routePolyline: JSON.stringify(input.routePolyline),
      paymentMethod: input.paymentMethod ?? 'cash',
      status: 'requested',
    })
    .returning()

  if (!trip) {
    throw new Error('Failed to create trip')
  }

  const io = getIo()
  io.to(userRoom(trip.riderId)).emit('trip:status', { status: 'requested' })
  await dispatchTripOffer(trip.id)

  return mapTripRow(trip)
}

async function assertDriverEligible(driverId: string): Promise<void> {
  const [profile] = await db
    .select()
    .from(driverProfiles)
    .where(eq(driverProfiles.userId, driverId))
    .limit(1)

  if (!profile) {
    throw new Error('Driver profile not found')
  }

  if (!profile.isApproved) {
    throw new Error('Driver account is not approved')
  }

  if (!profile.serviceTier) {
    throw new Error('Driver service tier is not assigned')
  }

  if (!profile.isOnline) {
    throw new Error('Driver is offline')
  }

  const activeTrip = await redis.get(`${TRIP_ACTIVE_KEY_PREFIX}${driverId}`)

  if (activeTrip) {
    throw new Error('Driver already has an active trip')
  }
}

export async function acceptTrip(tripId: string, driverId: string): Promise<Trip> {
  await assertDriverEligible(driverId)

  const offer = await getActiveOffer(tripId)

  if (!offer || offer.driverId !== driverId) {
    throw new Error('Offer expired or not assigned to you')
  }

  const [updated] = await db
    .update(trips)
    .set({ driverId, status: 'accepted' })
    .where(and(eq(trips.id, tripId), eq(trips.status, 'requested')))
    .returning()

  if (!updated) {
    throw new Error('Trip is no longer available')
  }

  await clearActiveOffer(tripId)
  await redis.set(`${TRIP_ACTIVE_KEY_PREFIX}${driverId}`, tripId)
  await redis.del(`${TRIP_REJECTED_KEY_PREFIX}${tripId}`)

  const [driver] = await db
    .select({
      name: users.name,
      vehicleType: driverProfiles.vehicleType,
      serviceTier: driverProfiles.serviceTier,
      plateNumber: driverProfiles.plateNumber,
    })
    .from(users)
    .innerJoin(driverProfiles, eq(driverProfiles.userId, users.id))
    .where(eq(users.id, driverId))
    .limit(1)

  const location = await getDriverLocationOrDefault(driverId, {
    lat: Number(updated.pickupLat),
    lng: Number(updated.pickupLng),
  })

  const acceptedPayload: TripAcceptedPayload = {
    driverId,
    driverName: driver?.name ?? null,
    vehicleType: driver?.vehicleType ?? 'car',
    serviceTier: driver?.serviceTier ?? 'basic',
    plate: driver?.plateNumber ?? '',
    lat: location.lat,
    lng: location.lng,
  }

  const io = getIo()
  io.to(userRoom(updated.riderId)).emit('trip:accepted', acceptedPayload)
  io.to(userRoom(driverId)).emit('trip:status', { status: 'accepted' })
  io.to(tripRoom(tripId)).emit('trip:status', { status: 'accepted' })

  void sendPushToUser(
    updated.riderId,
    {
      title: 'Driver accepted',
      body: `${driver?.name ?? 'Your driver'} is on the way`,
    },
    { tripId, type: 'trip_accepted' },
  )

  return mapTripRow(updated)
}

export async function rejectTrip(tripId: string, driverId: string): Promise<void> {
  const trip = await getTripById(tripId)

  if (!trip || trip.status !== 'requested') {
    throw new Error('Trip is not available for rejection')
  }

  const offer = await getActiveOffer(tripId)

  if (offer && offer.driverId !== driverId) {
    throw new Error('Offer not assigned to this driver')
  }

  await clearActiveOffer(tripId)
  await recordDriverRejection(tripId, driverId)
  await dispatchTripOffer(tripId)
}

async function assertAssignedDriver(trip: TripRow, driverId: string): Promise<void> {
  if (trip.driverId !== driverId) {
    throw new Error('Driver is not assigned to this trip')
  }
}

export async function advanceTripStatus(
  tripId: string,
  driverId: string,
  status: Extract<TripStatus, 'driver_arrived' | 'in_progress' | 'completed'>,
): Promise<Trip> {
  const trip = await getTripById(tripId)

  if (!trip) {
    throw new Error('Trip not found')
  }

  await assertAssignedDriver(trip, driverId)

  const allowedTransitions: Record<string, TripStatus> = {
    accepted: 'driver_arrived',
    driver_arrived: 'in_progress',
    in_progress: 'completed',
  }

  if (allowedTransitions[trip.status] !== status) {
    throw new Error('Invalid trip status transition')
  }

  const [updated] = await db
    .update(trips)
    .set({
      status,
      completedAt: status === 'completed' ? new Date() : null,
    })
    .where(eq(trips.id, tripId))
    .returning()

  if (!updated) {
    throw new Error('Failed to update trip status')
  }

  if (status === 'completed') {
    await redis.del(`${TRIP_ACTIVE_KEY_PREFIX}${driverId}`)
  }

  emitTripStatus(updated, status)

  return mapTripRow(updated)
}

export async function cancelTripWithNotify(
  tripId: string,
  userId: string,
  reason: string,
): Promise<Trip> {
  const trip = await getTripById(tripId)

  if (!trip) {
    throw new Error('Trip not found')
  }

  if (trip.riderId !== userId && trip.driverId !== userId) {
    throw new Error('Forbidden')
  }

  if (!CANCELLABLE_TRIP_STATUSES.includes(
    trip.status as (typeof CANCELLABLE_TRIP_STATUSES)[number],
  )) {
    throw new Error('Trip cannot be cancelled in its current status')
  }

  const [updated] = await db
    .update(trips)
    .set({ status: 'cancelled' })
    .where(eq(trips.id, tripId))
    .returning()

  if (!updated) {
    throw new Error('Failed to cancel trip')
  }

  await clearActiveOffer(tripId)

  if (updated.driverId) {
    await redis.del(`${TRIP_ACTIVE_KEY_PREFIX}${updated.driverId}`)
  }

  await redis.del(`${TRIP_REJECTED_KEY_PREFIX}${tripId}`)
  await clearNoDriversNotification(tripId)
  emitTripStatus(updated, 'cancelled')
  emitTripCancelled(updated, reason)

  return mapTripRow(updated)
}

export async function updateDriverLocation(
  driverId: string,
  lat: number,
  lng: number,
  bearing: number,
): Promise<void> {
  const payload = JSON.stringify({
    lat,
    lng,
    bearing,
    updatedAt: new Date().toISOString(),
  })

  await redis.set(
    `${DRIVER_LOC_KEY_PREFIX}${driverId}`,
    payload,
    'EX',
    DRIVER_LOC_TTL_SECONDS,
  )

  const activeTripId = await redis.get(`${TRIP_ACTIVE_KEY_PREFIX}${driverId}`)

  if (!activeTripId) {
    return
  }

  const trip = await getTripById(activeTripId)

  if (!trip) {
    return
  }

  const activeStatuses: TripStatus[] = ['accepted', 'driver_arrived', 'in_progress']

  if (!activeStatuses.includes(trip.status as TripStatus)) {
    return
  }

  getIo().to(userRoom(trip.riderId)).emit('driver:moved', { lat, lng, bearing })
  getIo().to(tripRoom(activeTripId)).emit('driver:moved', { lat, lng, bearing })
}
