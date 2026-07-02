import { OTP_KEY_PREFIX, OTP_TTL_SECONDS } from '../lib/constants.js'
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

export async function requestOtp(phone: string): Promise<void> {
  const code = generateOtpCode()
  await storeOtp(phone, code)
  await sendOtp(phone, code)
}
