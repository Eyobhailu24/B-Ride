'use client'

import { useRouter } from 'next/navigation'
import { apiRequest, clearAuth } from './api'
import { createJsonStore, notifyClientStoreChange, useIsHydrated } from './client-store'
import type { AdminStats, AuthResponse, AuthUser } from '../types/admin'
import type { Trip } from '../types/trip'
import type { FareConfig, PendingDriver } from '../types/admin'

const userStore = createJsonStore<AuthUser>('admin_user')

export function useAdminAuth(): {
  user: AuthUser | null
  isAuthReady: boolean
  logout: () => void
} {
  const router = useRouter()

  // Read through an external store rather than setting state in an effect:
  // localStorage is not available during the server render, and the stored
  // object is cached against its raw string so the snapshot stays stable.
  const user = userStore.useValue()
  const isAuthReady = useIsHydrated()

  const logout = (): void => {
    clearAuth()
    notifyClientStoreChange()
    router.push('/login')
  }

  return { user, isAuthReady, logout }
}

export async function requestAdminOtp(phone: string): Promise<void> {
  // mode 'login' makes the backend reject an unknown number with 404 instead
  // of creating a rider account for it.
  await apiRequest('/auth/otp/request', {
    method: 'POST',
    body: JSON.stringify({ phone, mode: 'login' }),
  })
}

export async function verifyAdminOtp(phone: string, code: string): Promise<AuthResponse> {
  const response = await apiRequest<AuthResponse>('/auth/otp/verify', {
    method: 'POST',
    body: JSON.stringify({ phone, code, mode: 'login' }),
  })

  if (response.user.role !== 'admin') {
    throw new Error('This account is not an admin user')
  }

  return response
}

export async function loadStats(): Promise<AdminStats> {
  return apiRequest<AdminStats>('/admin/stats')
}

export async function loadPendingDrivers(): Promise<PendingDriver[]> {
  const response = await apiRequest<{ drivers: PendingDriver[] }>('/admin/drivers/pending')
  return response.drivers
}

export async function approveDriver(
  driverProfileId: string,
  serviceTier: 'basic' | 'economy' | 'premium',
): Promise<void> {
  await apiRequest(`/admin/drivers/${driverProfileId}/approve`, {
    method: 'POST',
    body: JSON.stringify({ serviceTier }),
  })
}

export async function loadTrips(limit = 50): Promise<Trip[]> {
  const response = await apiRequest<{ trips: Trip[] }>(`/trips?limit=${limit}&offset=0`)
  return response.trips
}

export async function loadFareConfig(): Promise<FareConfig> {
  return apiRequest<FareConfig>('/admin/fare-config')
}

export async function saveFareConfig(config: FareConfig): Promise<FareConfig> {
  return apiRequest<FareConfig>('/admin/fare-config', {
    method: 'PUT',
    body: JSON.stringify(config),
  })
}
