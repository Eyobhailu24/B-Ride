import { and, eq, gte, inArray, sql } from 'drizzle-orm'
import { Hono } from 'hono'
import { z } from 'zod'
import { db } from '../db/index.js'
import { driverProfiles, trips, users } from '../db/schema.js'
import { DRIVER_ONLINE_KEY } from '../lib/constants.js'
import { mapDriverProfileRow } from '../lib/driver-mapper.js'
import { redis } from '../lib/redis.js'
import { authMiddleware, type AuthVariables } from '../middleware/auth.js'
import { requireRole } from '../middleware/role.js'
import { parseJsonBody } from '../middleware/validate.js'
import { getFareConfig, setFareConfig, type FareConfig } from '../services/fare-config.js'
import { SERVICE_TIERS } from '../types/service-tier.js'

const ACTIVE_TRIP_STATUSES = [
  'requested',
  'accepted',
  'driver_arrived',
  'in_progress',
] as const

function startOfToday(): Date {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

export const adminRoutes = new Hono<{ Variables: AuthVariables }>()

adminRoutes.use('*', authMiddleware)
adminRoutes.use('*', requireRole('admin'))

adminRoutes.get('/stats', async (c) => {
  try {
    const today = startOfToday()

    const [activeTripsResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(trips)
      .where(inArray(trips.status, [...ACTIVE_TRIP_STATUSES]))

    const [tripsTodayResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(trips)
      .where(gte(trips.createdAt, today))

    const [revenueTodayResult] = await db
      .select({ total: sql<number>`coalesce(sum(${trips.fare}), 0)::float` })
      .from(trips)
      .where(and(
        eq(trips.status, 'completed'),
        eq(trips.paymentStatus, 'paid'),
        gte(trips.completedAt, today),
      ))

    const onlineDrivers = await redis.scard(DRIVER_ONLINE_KEY)

    return c.json({
      activeTrips: Number(activeTripsResult?.count ?? 0),
      onlineDrivers,
      tripsToday: Number(tripsTodayResult?.count ?? 0),
      revenueTodayEtb: Number(revenueTodayResult?.total ?? 0),
    })
  } catch (error) {
    console.error('[routes:admin:stats]', error)
    return c.json({ message: 'Failed to load stats' }, 500)
  }
})

adminRoutes.get('/drivers/pending', async (c) => {
  try {
    const rows = await db
      .select({
        profile: driverProfiles,
        name: users.name,
        phone: users.phone,
      })
      .from(driverProfiles)
      .innerJoin(users, eq(driverProfiles.userId, users.id))
      .where(eq(driverProfiles.isApproved, false))

    return c.json({
      drivers: rows.map((row) => ({
        ...mapDriverProfileRow(row.profile),
        name: row.name,
        phone: row.phone,
      })),
    })
  } catch (error) {
    console.error('[routes:admin:drivers:pending]', error)
    return c.json({ message: 'Failed to load pending drivers' }, 500)
  }
})

adminRoutes.post('/drivers/:id/approve', async (c) => {
  try {
    const parsed = await parseJsonBody(c, z.object({
      serviceTier: z.enum(SERVICE_TIERS),
    }))

    if ('error' in parsed) {
      return parsed.error
    }

    const profileId = c.req.param('id')

    const [updated] = await db
      .update(driverProfiles)
      .set({
        isApproved: true,
        serviceTier: parsed.data.serviceTier,
      })
      .where(eq(driverProfiles.id, profileId))
      .returning()

    if (!updated) {
      return c.json({ message: 'Driver profile not found' }, 404)
    }

    return c.json(mapDriverProfileRow(updated))
  } catch (error) {
    console.error('[routes:admin:drivers:approve]', error)
    return c.json({ message: 'Failed to approve driver' }, 500)
  }
})

const fareConfigSchema = z.object({
  baseFare: z.number().positive(),
  perKm: z.number().positive(),
  minFare: z.number().positive(),
  surgeMultiplier: z.number().positive(),
  tierMultipliers: z.object({
    basic: z.number().positive(),
    economy: z.number().positive(),
    premium: z.number().positive(),
  }),
})

adminRoutes.get('/fare-config', async (c) => {
  try {
    const config = await getFareConfig()
    return c.json(config)
  } catch (error) {
    console.error('[routes:admin:fare-config:get]', error)
    return c.json({ message: 'Failed to load fare config' }, 500)
  }
})

adminRoutes.put('/fare-config', async (c) => {
  try {
    const parsed = await parseJsonBody(c, fareConfigSchema)

    if ('error' in parsed) {
      return parsed.error
    }

    const config: FareConfig = parsed.data
    await setFareConfig(config)

    return c.json(config)
  } catch (error) {
    console.error('[routes:admin:fare-config:put]', error)
    return c.json({ message: 'Failed to update fare config' }, 500)
  }
})
