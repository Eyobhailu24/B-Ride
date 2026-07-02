import type { UserRole } from './user.js'

declare module 'socket.io' {
  interface SocketData {
    userId: string
    userRole: UserRole
  }
}
