import {
  OTP_KEY_PREFIX,
  OTP_RATE_KEY_PREFIX,
  OTP_REQUEST_LIMIT,
  OTP_REQUEST_WINDOW_SECONDS,
  OTP_TTL_SECONDS,
} from '../lib/constants.js'
import { redis } from '../lib/redis.js'
import { sendOtp } from './sms.js'

export function generateOtpCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

export async function storeOtp(phone: string, code: string): Promise<void> {
  await redis.set(`${OTP_KEY_PREFIX}${phone}`, code, 'EX', OTP_TTL_SECONDS)
}

export async function verifyOtp(phone: string, code: string): Promise<boolean> {
  const stored = await redis.get(`${OTP_KEY_PREFIX}${phone}`)

  if (!stored || stored !== code) {
    return false
  }

  await redis.del(`${OTP_KEY_PREFIX}${phone}`)
  return true
}

/**
 * Fixed-window quota per phone. Returns false once the caller has exhausted
 * OTP_REQUEST_LIMIT sends inside the window, so a number cannot be used to
 * pump SMS or to brute-force codes by continually reissuing them.
 */
export async function consumeOtpRequestQuota(phone: string): Promise<boolean> {
  const key = `${OTP_RATE_KEY_PREFIX}${phone}`
  const count = await redis.incr(key)

  if (count === 1) {
    await redis.expire(key, OTP_REQUEST_WINDOW_SECONDS)
  }

  return count <= OTP_REQUEST_LIMIT
}

export async function requestOtp(phone: string): Promise<void> {
  const code = generateOtpCode()
  await storeOtp(phone, code)
  await sendOtp(phone, code)
}
