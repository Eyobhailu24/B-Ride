import { createMiddleware } from 'hono/factory'
import { verifyAccessToken } from '../lib/jwt.js'
import type { UserRole } from '../types/user.js'

export type AuthVariables = {
  userId: string
  userRole: UserRole
}

export const authMiddleware = createMiddleware<{ Variables: AuthVariables }>(
  async (c, next) => {
    const authHeader = c.req.header('Authorization')

    if (!authHeader?.startsWith('Bearer ')) {
      return c.json({ message: 'Unauthorized' }, 401)
    }

    const token = authHeader.slice('Bearer '.length)

    try {
      const payload = verifyAccessToken(token)
      c.set('userId', payload.userId)
      c.set('userRole', payload.role)
      await next()
    } catch (error) {
      console.error('[middleware:auth]', error)
      return c.json({ message: 'Unauthorized' }, 401)
    }
  },
)
