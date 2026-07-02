import { eq } from 'drizzle-orm'
import { Hono } from 'hono'
import { z } from 'zod'
import { db } from '../db/index.js'
import { users } from '../db/schema.js'
import { PHONE_REGEX } from '../lib/constants.js'
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../lib/jwt.js'
import { parseJsonBody } from '../middleware/validate.js'
import { requestOtp, verifyOtp } from '../services/otp.js'
import { createSession, refreshSession } from '../services/session.js'
import type { AuthUser, UserRole } from '../types/user.js'

const phoneSchema = z
  .string()
  .regex(PHONE_REGEX, 'Phone must be E.164 format, e.g. +251911234567')

const otpRequestSchema = z.object({
  phone: phoneSchema,
})

const otpVerifySchema = z.object({
  phone: phoneSchema,
  code: z.string().regex(/^[0-9]{6}$/, 'OTP must be 6 digits'),
})

const refreshSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
})

function toAuthUser(user: {
  id: string
  phone: string
  name: string | null
  role: string
}): AuthUser {
  return {
    id: user.id,
    phone: user.phone,
    name: user.name,
    role: user.role as UserRole,
  }
}

function issueTokens(user: AuthUser): { accessToken: string; refreshToken: string } {
  const payload = { userId: user.id, role: user.role }

  return {
    accessToken: signAccessToken(payload),
    refreshToken: signRefreshToken(payload),
  }
}

export const authRoutes = new Hono()

authRoutes.post('/otp/request', async (c) => {
  try {
    const parsed = await parseJsonBody(c, otpRequestSchema)

    if ('error' in parsed) {
      return parsed.error
    }

    await requestOtp(parsed.data.phone)

    return c.json({ message: 'OTP sent' })
  } catch (error) {
    console.error('[routes:auth:otp/request]', error)
    return c.json({ message: 'Failed to send OTP' }, 500)
  }
})

authRoutes.post('/otp/verify', async (c) => {
  try {
    const parsed = await parseJsonBody(c, otpVerifySchema)

    if ('error' in parsed) {
      return parsed.error
    }

    const { phone, code } = parsed.data
    const isValid = await verifyOtp(phone, code)

    if (!isValid) {
      return c.json({ message: 'Invalid or expired OTP' }, 401)
    }

    const [existing] = await db
      .select()
      .from(users)
      .where(eq(users.phone, phone))
      .limit(1)

    const user = existing
      ?? (await db
        .insert(users)
        .values({ phone })
        .returning()
        .then((rows) => rows[0]))

    if (!user) {
      return c.json({ message: 'Failed to create user' }, 500)
    }

    const authUser = toAuthUser(user)
    await createSession(authUser.id)

    const tokens = issueTokens(authUser)

    return c.json({
      ...tokens,
      user: authUser,
    })
  } catch (error) {
    console.error('[routes:auth:otp/verify]', error)
    return c.json({ message: 'Failed to verify OTP' }, 500)
  }
})

authRoutes.post('/refresh', async (c) => {
  try {
    const parsed = await parseJsonBody(c, refreshSchema)

    if ('error' in parsed) {
      return parsed.error
    }

    let payload

    try {
      payload = verifyRefreshToken(parsed.data.refreshToken)
    } catch {
      return c.json({ message: 'Invalid refresh token' }, 401)
    }

    const sessionValid = await refreshSession(payload.userId)

    if (!sessionValid) {
      return c.json({ message: 'Session expired' }, 401)
    }

    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, payload.userId))
      .limit(1)

    if (!user) {
      return c.json({ message: 'User not found' }, 404)
    }

    const authUser = toAuthUser(user)
    const tokens = issueTokens(authUser)

    return c.json(tokens)
  } catch (error) {
    console.error('[routes:auth:refresh]', error)
    return c.json({ message: 'Failed to refresh token' }, 500)
  }
})
