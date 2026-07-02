import { SESSION_KEY_PREFIX, SESSION_TTL_SECONDS } from '../lib/constants.js'
import { redis } from '../lib/redis.js'

export async function createSession(userId: string): Promise<void> {
  await redis.set(`${SESSION_KEY_PREFIX}${userId}`, userId, 'EX', SESSION_TTL_SECONDS)
}

export async function refreshSession(userId: string): Promise<boolean> {
  const session = await redis.get(`${SESSION_KEY_PREFIX}${userId}`)

  if (!session) {
    return false
  }

  await redis.set(`${SESSION_KEY_PREFIX}${userId}`, userId, 'EX', SESSION_TTL_SECONDS)
  return true
}

export async function invalidateSession(userId: string): Promise<void> {
  await redis.del(`${SESSION_KEY_PREFIX}${userId}`)
}
