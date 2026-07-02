import type { Server as SocketServer } from 'socket.io'

let ioInstance: SocketServer | null = null

export function setIo(io: SocketServer): void {
  ioInstance = io
}

export function getIo(): SocketServer {
  if (!ioInstance) {
    throw new Error('[io] Socket.IO server is not initialized')
  }

  return ioInstance
}

export function userRoom(userId: string): string {
  return `user:${userId}`
}

export function tripRoom(tripId: string): string {
  return `trip:${tripId}`
}
