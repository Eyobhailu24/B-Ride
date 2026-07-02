import { eq } from 'drizzle-orm'
import { Hono } from 'hono'
import { z } from 'zod'
import { db } from '../db/index.js'
import { users } from '../db/schema.js'
import { authMiddleware, type AuthVariables } from '../middleware/auth.js'
import { parseJsonBody } from '../middleware/validate.js'
import type { AuthUser } from '../types/user.js'

const updateProfileSchema = z.object({
  name: z.string().min(1).max(100),
})

const fcmTokenSchema = z.object({
  fcmToken: z.string().min(1),
})

function mapUserRow(row: typeof users.$inferSelect): AuthUser {
  return {
    id: row.id,
    phone: row.phone,
    name: row.name,
    role: row.role as AuthUser['role'],
  }
}

export const userRoutes = new Hono<{ Variables: AuthVariables }>()

userRoutes.use('*', authMiddleware)

userRoutes.get('/profile', async (c) => {
  try {
    const userId = c.get('userId')

    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1)

    if (!user) {
      return c.json({ message: 'User not found' }, 404)
    }

    return c.json(mapUserRow(user))
  } catch (error) {
    console.error('[routes:users:profile:get]', error)
    return c.json({ message: 'Failed to get profile' }, 500)
  }
})

userRoutes.patch('/profile', async (c) => {
  try {
    const parsed = await parseJsonBody(c, updateProfileSchema)

    if ('error' in parsed) {
      return parsed.error
    }

    const userId = c.get('userId')

    const [updated] = await db
      .update(users)
      .set({ name: parsed.data.name })
      .where(eq(users.id, userId))
      .returning()

    if (!updated) {
      return c.json({ message: 'User not found' }, 404)
    }

    return c.json(mapUserRow(updated))
  } catch (error) {
    console.error('[routes:users:profile:patch]', error)
    return c.json({ message: 'Failed to update profile' }, 500)
  }
})

userRoutes.post('/fcm-token', async (c) => {
  try {
    const parsed = await parseJsonBody(c, fcmTokenSchema)

    if ('error' in parsed) {
      return parsed.error
    }

    const userId = c.get('userId')

    const [updated] = await db
      .update(users)
      .set({ fcmToken: parsed.data.fcmToken })
      .where(eq(users.id, userId))
      .returning()

    if (!updated) {
      return c.json({ message: 'User not found' }, 404)
    }

    return c.json({ saved: true })
  } catch (error) {
    console.error('[routes:users:fcm-token]', error)
    return c.json({ message: 'Failed to save push token' }, 500)
  }
})
