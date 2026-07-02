import { and, eq, gte, lte, sql } from 'drizzle-orm'
import { Hono } from 'hono'
import { z } from 'zod'
import { db } from '../db/index.js'
import { driverProfiles, trips, users } from '../db/schema.js'
import {
  DRIVER_LOC_KEY_PREFIX,
  DRIVER_LOC_TTL_SECONDS,
  DRIVER_ONLINE_KEY,
} from '../lib/constants.js'
import { mapDriverProfileRow } from '../lib/driver-mapper.js'
import { redis } from '../lib/redis.js'
import { authMiddleware, type AuthVariables } from '../middleware/auth.js'
import { requireRole } from '../middleware/role.js'
import { parseJsonBody } from '../middleware/validate.js'
import { findNearbyDrivers } from '../services/matching.js'
import { retryWaitingTripOffers } from '../services/trip-lifecycle.js'
import { SERVICE_TIERS } from '../types/service-tier.js'

const profileSchema = z.object({
  vehicleType: z.enum(['bajaj', 'taxi', 'car']),
  plateNumber: z.string().min(1).max(20),
  vehicleMake: z.string().max(50).optional(),
  vehicleModel: z.string().max(50).optional(),
  vehicleColor: z.string().max(30).optional(),
})

const goOnlineSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
})

const earningsQuerySchema = z.object({
  from: z.string().datetime(),
  to: z.string().datetime(),
})

const nearbyQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  serviceTier: z.enum(SERVICE_TIERS).optional(),
})

export const driverRoutes = new Hono<{ Variables: AuthVariables }>()

driverRoutes.use('*', authMiddleware)

driverRoutes.post('/profile', async (c) => {
  try {
    const parsed = await parseJsonBody(c, profileSchema)

    if ('error' in parsed) {
      return parsed.error
    }

    const userId = c.get('userId')
    const { vehicleType, plateNumber, vehicleMake, vehicleModel, vehicleColor } = parsed.data

    const [existing] = await db
      .select()
      .from(driverProfiles)
      .where(eq(driverProfiles.userId, userId))
      .limit(1)

    const profile = existing
      ? (await db
        .update(driverProfiles)
        .set({
          vehicleType,
          plateNumber,
          vehicleMake: vehicleMake ?? null,
          vehicleModel: vehicleModel ?? null,
          vehicleColor: vehicleColor ?? null,
        })
        .where(eq(driverProfiles.userId, userId))
        .returning()
        .then((rows) => rows[0]))
      : (await db
        .insert(driverProfiles)
        .values({
          userId,
          vehicleType,
          plateNumber,
          vehicleMake: vehicleMake ?? null,
          vehicleModel: vehicleModel ?? null,
          vehicleColor: vehicleColor ?? null,
        })
        .returning()
        .then((rows) => rows[0]))

    if (!profile) {
      return c.json({ message: 'Failed to save driver profile' }, 500)
    }

    await db
      .update(users)
      .set({ role: 'driver' })
      .where(eq(users.id, userId))

    return c.json(mapDriverProfileRow(profile))
  } catch (error) {
    console.error('[routes:drivers:profile:create]', error)
    return c.json({ message: 'Failed to save driver profile' }, 500)
  }
})

driverRoutes.get('/nearby', requireRole('rider'), async (c) => {
  try {
    const query = nearbyQuerySchema.safeParse({
      lat: c.req.query('lat'),
      lng: c.req.query('lng'),
      serviceTier: c.req.query('serviceTier'),
    })

    if (!query.success) {
      const message = query.error.errors[0]?.message ?? 'Invalid query parameters'
      return c.json({ message }, 400)
    }

    const drivers = await findNearbyDrivers(
      { lat: query.data.lat, lng: query.data.lng },
      query.data.serviceTier,
    )

    return c.json({ drivers })
  } catch (error) {
    console.error('[routes:drivers:nearby]', error)
    return c.json({ message: 'Failed to load nearby drivers' }, 500)
  }
})

driverRoutes.use('*', requireRole('driver'))

driverRoutes.get('/profile', async (c) => {
  try {
    const userId = c.get('userId')

    const [row] = await db
      .select({
        profile: driverProfiles,
        name: users.name,
      })
      .from(driverProfiles)
      .innerJoin(users, eq(driverProfiles.userId, users.id))
      .where(eq(driverProfiles.userId, userId))
      .limit(1)

    if (!row) {
      return c.json({ message: 'Driver profile not found' }, 404)
    }

    return c.json({
      ...mapDriverProfileRow(row.profile),
      name: row.name,
    })
  } catch (error) {
    console.error('[routes:drivers:profile:get]', error)
    return c.json({ message: 'Failed to get driver profile' }, 500)
  }
})

driverRoutes.post('/online', async (c) => {
  try {
    const parsed = await parseJsonBody(c, goOnlineSchema)

    if ('error' in parsed) {
      return parsed.error
    }

    const userId = c.get('userId')

    const [profile] = await db
      .select()
      .from(driverProfiles)
      .where(eq(driverProfiles.userId, userId))
      .limit(1)

    if (!profile) {
      return c.json({ message: 'Driver profile not found' }, 404)
    }

    if (!profile.isApproved) {
      return c.json({ message: 'Driver account is not approved yet' }, 403)
    }

    if (!profile.serviceTier) {
      return c.json({ message: 'Driver service tier not assigned yet' }, 403)
    }

    const { lat, lng } = parsed.data
    const now = new Date().toISOString()

    await redis.sadd(DRIVER_ONLINE_KEY, userId)
    await redis.set(
      `${DRIVER_LOC_KEY_PREFIX}${userId}`,
      JSON.stringify({ lat, lng, bearing: 0, updatedAt: now }),
      'EX',
      DRIVER_LOC_TTL_SECONDS,
    )

    await db
      .update(driverProfiles)
      .set({ isOnline: true })
      .where(eq(driverProfiles.userId, userId))

    void retryWaitingTripOffers()

    return c.json({ isOnline: true })
  } catch (error) {
    console.error('[routes:drivers:online]', error)
    return c.json({ message: 'Failed to go online' }, 500)
  }
})

driverRoutes.post('/offline', async (c) => {
  try {
    const userId = c.get('userId')

    await redis.srem(DRIVER_ONLINE_KEY, userId)
    await redis.del(`${DRIVER_LOC_KEY_PREFIX}${userId}`)

    await db
      .update(driverProfiles)
      .set({ isOnline: false })
      .where(eq(driverProfiles.userId, userId))

    return c.json({ isOnline: false })
  } catch (error) {
    console.error('[routes:drivers:offline]', error)
    return c.json({ message: 'Failed to go offline' }, 500)
  }
})

driverRoutes.get('/earnings', async (c) => {
  try {
    const userId = c.get('userId')
    const query = earningsQuerySchema.safeParse({
      from: c.req.query('from'),
      to: c.req.query('to'),
    })

    if (!query.success) {
      const message = query.error.errors[0]?.message ?? 'Invalid query parameters'
      return c.json({ message }, 400)
    }

    const fromDate = new Date(query.data.from)
    const toDate = new Date(query.data.to)

    const [result] = await db
      .select({
        totalEtb: sql<number>`coalesce(sum(${trips.fare}), 0)::float`,
        tripCount: sql<number>`count(*)::int`,
      })
      .from(trips)
      .where(and(
        eq(trips.driverId, userId),
        eq(trips.status, 'completed'),
        gte(trips.completedAt, fromDate),
        lte(trips.completedAt, toDate),
      ))

    return c.json({
      totalEtb: Number(result?.totalEtb ?? 0),
      tripCount: Number(result?.tripCount ?? 0),
    })
  } catch (error) {
    console.error('[routes:drivers:earnings]', error)
    return c.json({ message: 'Failed to get earnings' }, 500)
  }
})
