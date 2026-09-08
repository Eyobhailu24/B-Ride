import type { AuthUser } from '../types/user'
import { apiRequest } from './api'

export type AuthMode = 'login' | 'signup'

export type VerifyResponse = {
  accessToken: string
  refreshToken: string
  user: AuthUser
}

export function toE164(nineDigits: string): string {
  return `+251${nineDigits}`
}

export async function requestOtp(phone: string, mode: AuthMode): Promise<void> {
  await apiRequest('/auth/otp/request', {
    method: 'POST',
    body: JSON.stringify({ phone, mode }),
  })
}

export async function verifyOtp(
  phone: string,
  code: string,
  mode: AuthMode,
  name?: string,
): Promise<VerifyResponse> {
  return apiRequest<VerifyResponse>('/auth/otp/verify', {
    method: 'POST',
    body: JSON.stringify({ phone, code, mode, ...(name ? { name } : {}) }),
  })
}
