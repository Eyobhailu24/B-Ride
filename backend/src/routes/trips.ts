import { desc, eq } from 'drizzle-orm'
import { Hono } from 'hono'
import { z } from 'zod'
import { db } from '../db/index.js'
import { trips } from '../db/schema.js'
import { mapTripRow } from '../lib/trip-mapper.js'
import { authMiddleware, type AuthVariables } from '../middleware/auth.js'
import { requireRole } from '../middleware/role.js'
import { parseJsonBody } from '../middleware/validate.js'
import { calculateAllTierFares, calculateFare } from '../services/fare.js'
import { getRoute, NoRouteError, OsrmUnavailableError } from '../services/osrm.js'
import { cancelTripWithNotify, createTripAndMatch } from '../services/trip-lifecycle.js'
import { SERVICE_TIERS } from '../types/service-tier.js'

const coordinateSchema = z.number().min(-90).max(90)

const tripLocationSchema = z.object({
  pickupLat: coordinateSchema,
  pickupLng: z.number().min(-180).max(180),
  pickupAddress: z.string().optional(),
  dropLat: coordinateSchema,
  dropLng: z.number().min(-180).max(180),
  dropAddress: z.string().optional(),
})

const createTripSchema = tripLocationSchema.extend({
  paymentMethod: z.enum(['cash', 'telebirr', 'card']).optional(),
  serviceTier: z.enum(SERVICE_TIERS),
})

const cancelTripSchema = z.object({
  reason: z.string().min(1, 'Cancellation reason is required'),
})

const listTripsSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
})

function canAccessTrip(
  trip: typeof trips.$inferSelect,
  userId: string,
): boolean {
  return trip.riderId === userId || trip.driverId === userId
}

export const tripRoutes = new Hono<{ Variables: AuthVariables }>()

tripRoutes.use('*', authMiddleware)

tripRoutes.post('/quote', requireRole('rider'), async (c) => {
  try {
    const parsed = await parseJsonBody(c, tripLocationSchema)

    if ('error' in parsed) {
      return parsed.error
    }

    const body = parsed.data
    const route = await getRoute(
      { lat: body.pickupLat, lng: body.pickupLng },
      { lat: body.dropLat, lng: body.dropLng },
    )

    const fares = await calculateAllTierFares(route.distanceKm)

    return c.json({
      distanceKm: route.distanceKm,
      durationMin: route.durationMin,
      fares,
      polyline: route.polyline,
    })
  } catch (error) {
    console.error('[routes:trips:quote]', error)

    // Unroutable coordinates are the caller's input, not an outage.
    if (error instanceof NoRouteError) {
      return c.json(
        { message: 'No drivable route between these locations. Check the pickup and destination.' },
        422,
      )
    }

    if (error instanceof OsrmUnavailableError) {
      return c.json({ message: 'Routing service unavailable' }, 503)
    }

    return c.json({ message: 'Failed to quote trip' }, 500)
  }
})

tripRoutes.post('/', requireRole('rider'), async (c) => {
  try {
    const parsed = await parseJsonBody(c, createTripSchema)

    if ('error' in parsed) {
      return parsed.error
    }

    const riderId = c.get('userId')
    const body = parsed.data

    const route = await getRoute(
      { lat: body.pickupLat, lng: body.pickupLng },
      { lat: body.dropLat, lng: body.dropLng },
    )

    const fare = await calculateFare(route.distanceKm, body.serviceTier)

    const trip = await createTripAndMatch({
      riderId,
      pickupLat: body.pickupLat,
      pickupLng: body.pickupLng,
      pickupAddress: body.pickupAddress,
      dropLat: body.dropLat,
      dropLng: body.dropLng,
      dropAddress: body.dropAddress,
      distanceKm: route.distanceKm,
      durationMin: route.durationMin,
      fare,
      serviceTier: body.serviceTier,
      routePolyline: route.polyline,
      paymentMethod: body.paymentMethod,
    })

    return c.json(trip, 201)
  } catch (error) {
    console.error('[routes:trips:create]', error)

    // Unroutable coordinates are the caller's input, not an outage.
    if (error instanceof NoRouteError) {
      return c.json(
        { message: 'No drivable route between these locations. Check the pickup and destination.' },
        422,
      )
    }

    if (error instanceof OsrmUnavailableError) {
      return c.json({ message: 'Routing service unavailable' }, 503)
    }

    return c.json({ message: 'Failed to create trip' }, 500)
  }
})

tripRoutes.get('/', async (c) => {
  try {
    const userId = c.get('userId')
    const userRole = c.get('userRole')
    const query = listTripsSchema.safeParse({
      limit: c.req.query('limit'),
      offset: c.req.query('offset'),
    })

    if (!query.success) {
      const message = query.error.errors[0]?.message ?? 'Invalid query parameters'
      return c.json({ message }, 400)
    }

    const { limit, offset } = query.data
    const roleFilter = userRole === 'driver'
      ? eq(trips.driverId, userId)
      : eq(trips.riderId, userId)

    const rows = await db
      .select()
      .from(trips)
      .where(roleFilter)
      .orderBy(desc(trips.createdAt))
      .limit(limit)
      .offset(offset)

    return c.json({ trips: rows.map(mapTripRow) })
  } catch (error) {
    console.error('[routes:trips:list]', error)
    return c.json({ message: 'Failed to list trips' }, 500)
  }
})

tripRoutes.get('/:id', async (c) => {
  try {
    const userId = c.get('userId')
    const tripId = c.req.param('id')

    const [trip] = await db
      .select()
      .from(trips)
      .where(eq(trips.id, tripId))
      .limit(1)

    if (!trip) {
      return c.json({ message: 'Trip not found' }, 404)
    }

    if (!canAccessTrip(trip, userId)) {
      return c.json({ message: 'Forbidden' }, 403)
    }

    return c.json(mapTripRow(trip))
  } catch (error) {
    console.error('[routes:trips:get]', error)
    return c.json({ message: 'Failed to get trip' }, 500)
  }
})

tripRoutes.post('/:id/cancel', async (c) => {
  try {
    const parsed = await parseJsonBody(c, cancelTripSchema)

    if ('error' in parsed) {
      return parsed.error
    }

    const userId = c.get('userId')
    const tripId = c.req.param('id')

    const trip = await cancelTripWithNotify(tripId, userId, parsed.data.reason)

    return c.json(trip)
  } catch (error) {
    console.error('[routes:trips:cancel]', error)

    if (error instanceof Error) {
      if (error.message === 'Trip not found') {
        return c.json({ message: error.message }, 404)
      }

      if (error.message === 'Forbidden') {
        return c.json({ message: error.message }, 403)
      }

      if (error.message === 'Trip cannot be cancelled in its current status') {
        return c.json({ message: error.message }, 400)
      }
    }

    return c.json({ message: 'Failed to cancel trip' }, 500)
  }
})
