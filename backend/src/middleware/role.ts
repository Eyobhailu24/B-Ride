import { createMiddleware } from 'hono/factory'
import type { AuthVariables } from './auth.js'
import type { UserRole } from '../types/user.js'

export function requireRole(...roles: UserRole[]) {
  return createMiddleware<{ Variables: AuthVariables }>(async (c, next) => {
    const role = c.get('userRole')

    if (!roles.includes(role)) {
      return c.json({ message: 'Forbidden' }, 403)
    }

    await next()
  })
}
