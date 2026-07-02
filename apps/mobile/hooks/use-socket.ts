import { useEffect } from 'react'
import { connectSocket, disconnectSocket } from '../lib/socket'
import { registerPushToken } from '../lib/push'
import { useAuthStore } from '../store/auth-store'

export function useSocket(): void {
  const user = useAuthStore((state) => state.user)
  const isHydrated = useAuthStore((state) => state.isHydrated)

  useEffect(() => {
    if (!isHydrated || !user) {
      disconnectSocket()
      return
    }

    void connectSocket()
    void registerPushToken()

    return () => {
      disconnectSocket()
    }
  }, [isHydrated, user?.id])
}
