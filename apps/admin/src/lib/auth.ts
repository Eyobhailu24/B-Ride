'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { apiRequest, clearAuth, getStoredUser } from '../lib/api'
import type { AdminStats, AuthResponse, AuthUser } from '../types/admin'

export function useAdminAuth(): {
  user: AuthUser | null
  isAuthReady: boolean
  logout: () => void
} {
  const router = useRouter()
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isAuthReady, setIsAuthReady] = useState(false)

  useEffect(() => {
    setUser(getStoredUser<AuthUser>())
    setIsAuthReady(true)
  }, [])

  const logout = (): void => {
    clearAuth()
    setUser(null)
    router.push('/login')
  }

  return { user, isAuthReady, logout }
}

export async function loadStats(): Promise<AdminStats> {
  return apiRequest<AdminStats>('/admin/stats')
}

export async function verifyAdminOtp(phone: string, code: string): Promise<AuthResponse> {
  const response = await apiRequest<AuthResponse>('/auth/otp/verify', {
    method: 'POST',
    body: JSON.stringify({ phone, code }),
  })

  if (response.user.role !== 'admin') {
    throw new Error('This account is not an admin user')
  }

  return response
}
