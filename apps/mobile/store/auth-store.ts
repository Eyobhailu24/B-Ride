import { create } from 'zustand'
import { clearAuth, getStoredUser, saveAuth } from '../lib/auth'
import { disconnectSocket } from '../lib/socket'
import type { AuthUser } from '../types/user'

type AuthState = {
  user: AuthUser | null
  isHydrated: boolean
  hydrate: () => Promise<void>
  setAuth: (accessToken: string, refreshToken: string, user: AuthUser) => Promise<void>
  logout: () => Promise<void>
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isHydrated: false,

  hydrate: async () => {
    const user = await getStoredUser()
    set({ user, isHydrated: true })
  },

  setAuth: async (accessToken, refreshToken, user) => {
    await saveAuth(accessToken, refreshToken, user)
    set({ user })
  },

  logout: async () => {
    disconnectSocket()
    await clearAuth()
    set({ user: null })
  },
}))
