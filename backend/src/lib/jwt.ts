import jwt from 'jsonwebtoken'
import type { UserRole } from '../types/user.js'

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET

  if (!secret) {
    throw new Error('[jwt] JWT_SECRET is not set')
  }

  return secret
}

export type TokenPayload = {
  userId: string
  role: UserRole
  type: 'access' | 'refresh'
}

type SignPayload = {
  userId: string
  role: UserRole
}

function parseTokenPayload(decoded: unknown): TokenPayload {
  if (typeof decoded !== 'object' || decoded === null) {
    throw new Error('Invalid token payload')
  }

  const payload = decoded as Record<string, unknown>

  if (
    typeof payload.userId !== 'string'
    || typeof payload.role !== 'string'
    || (payload.type !== 'access' && payload.type !== 'refresh')
  ) {
    throw new Error('Invalid token payload')
  }

  return {
    userId: payload.userId,
    role: payload.role as UserRole,
    type: payload.type,
  }
}

export function signAccessToken(payload: SignPayload): string {
  return jwt.sign({ ...payload, type: 'access' }, getJwtSecret(), { expiresIn: '24h' })
}

export function signRefreshToken(payload: SignPayload): string {
  return jwt.sign({ ...payload, type: 'refresh' }, getJwtSecret(), { expiresIn: '30d' })
}

export function verifyAccessToken(token: string): TokenPayload {
  const payload = parseTokenPayload(jwt.verify(token, getJwtSecret()))

  if (payload.type !== 'access') {
    throw new Error('Invalid token type')
  }

  return payload
}

export function verifyRefreshToken(token: string): TokenPayload {
  const payload = parseTokenPayload(jwt.verify(token, getJwtSecret()))

  if (payload.type !== 'refresh') {
    throw new Error('Invalid token type')
  }

  return payload
}
