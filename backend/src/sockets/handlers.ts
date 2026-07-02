import type { Server as SocketServer, Socket } from 'socket.io'
import { z } from 'zod'
import { verifyAccessToken } from '../lib/jwt.js'
import { tripRoom, userRoom } from '../lib/io.js'
import {
  acceptTrip,
  advanceTripStatus,
  cancelTripWithNotify,
  rejectTrip,
  updateDriverLocation,
} from '../services/trip-lifecycle.js'

const locationUpdateSchema = z.object({
  driverId: z.string().uuid(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  bearing: z.number().min(0).max(360),
})

const tripAcceptSchema = z.object({
  tripId: z.string().uuid(),
  driverId: z.string().uuid(),
})

const tripRejectSchema = z.object({
  tripId: z.string().uuid(),
  driverId: z.string().uuid(),
})

const tripIdSchema = z.object({
  tripId: z.string().uuid(),
})

const tripCancelSchema = z.object({
  tripId: z.string().uuid(),
  cancelledBy: z.enum(['rider', 'driver']),
  reason: z.string().min(1),
})

function parsePayload<T extends z.ZodType>(
  schema: T,
  payload: unknown,
): z.infer<T> | null {
  const result = schema.safeParse(payload)
  return result.success ? result.data : null
}

function socketError(socket: Socket, message: string): void {
  socket.emit('error', { message })
}

export function registerSocketHandlers(io: SocketServer): void {
  io.use((socket, next) => {
    const token = socket.handshake.auth.token

    if (typeof token !== 'string' || token.length === 0) {
      next(new Error('Unauthorized'))
      return
    }

    try {
      const payload = verifyAccessToken(token)
      socket.data.userId = payload.userId
      socket.data.userRole = payload.role
      next()
    } catch (error) {
      console.error('[sockets:auth]', error)
      next(new Error('Unauthorized'))
    }
  })

  io.on('connection', (socket) => {
    const { userId } = socket.data

    socket.join(userRoom(userId))

    socket.on('trip:join', (payload: unknown) => {
      const data = parsePayload(tripIdSchema, payload)

      if (!data) {
        socketError(socket, 'Invalid trip:join payload')
        return
      }

      socket.join(tripRoom(data.tripId))
    })

    socket.on('location:update', async (payload: unknown) => {
      try {
        if (socket.data.userRole !== 'driver') {
          socketError(socket, 'Only drivers can send location updates')
          return
        }

        const data = parsePayload(locationUpdateSchema, payload)

        if (!data) {
          socketError(socket, 'Invalid location:update payload')
          return
        }

        if (data.driverId !== socket.data.userId) {
          socketError(socket, 'Driver ID mismatch')
          return
        }

        await updateDriverLocation(data.driverId, data.lat, data.lng, data.bearing)
      } catch (error) {
        console.error('[sockets:location:update]', error)
        socketError(socket, 'Failed to update location')
      }
    })

    socket.on('trip:accept', async (payload: unknown) => {
      try {
        if (socket.data.userRole !== 'driver') {
          socketError(socket, 'Only drivers can accept trips')
          return
        }

        const data = parsePayload(tripAcceptSchema, payload)

        if (!data) {
          socketError(socket, 'Invalid trip:accept payload')
          return
        }

        if (data.driverId !== socket.data.userId) {
          socketError(socket, 'Driver ID mismatch')
          return
        }

        const trip = await acceptTrip(data.tripId, data.driverId)
        socket.join(tripRoom(trip.id))
      } catch (error) {
        console.error('[sockets:trip:accept]', error)
        socketError(socket, error instanceof Error ? error.message : 'Failed to accept trip')
      }
    })

    socket.on('trip:reject', async (payload: unknown) => {
      try {
        if (socket.data.userRole !== 'driver') {
          socketError(socket, 'Only drivers can reject trips')
          return
        }

        const data = parsePayload(tripRejectSchema, payload)

        if (!data) {
          socketError(socket, 'Invalid trip:reject payload')
          return
        }

        if (data.driverId !== socket.data.userId) {
          socketError(socket, 'Driver ID mismatch')
          return
        }

        await rejectTrip(data.tripId, data.driverId)
      } catch (error) {
        console.error('[sockets:trip:reject]', error)
        socketError(socket, error instanceof Error ? error.message : 'Failed to reject trip')
      }
    })

    socket.on('trip:arrived', async (payload: unknown) => {
      try {
        const data = parsePayload(tripIdSchema, payload)

        if (!data) {
          socketError(socket, 'Invalid trip:arrived payload')
          return
        }

        await advanceTripStatus(data.tripId, socket.data.userId, 'driver_arrived')
      } catch (error) {
        console.error('[sockets:trip:arrived]', error)
        socketError(socket, error instanceof Error ? error.message : 'Failed to mark arrival')
      }
    })

    socket.on('trip:start', async (payload: unknown) => {
      try {
        const data = parsePayload(tripIdSchema, payload)

        if (!data) {
          socketError(socket, 'Invalid trip:start payload')
          return
        }

        await advanceTripStatus(data.tripId, socket.data.userId, 'in_progress')
      } catch (error) {
        console.error('[sockets:trip:start]', error)
        socketError(socket, error instanceof Error ? error.message : 'Failed to start trip')
      }
    })

    socket.on('trip:complete', async (payload: unknown) => {
      try {
        const data = parsePayload(tripIdSchema, payload)

        if (!data) {
          socketError(socket, 'Invalid trip:complete payload')
          return
        }

        await advanceTripStatus(data.tripId, socket.data.userId, 'completed')
      } catch (error) {
        console.error('[sockets:trip:complete]', error)
        socketError(socket, error instanceof Error ? error.message : 'Failed to complete trip')
      }
    })

    socket.on('trip:cancel', async (payload: unknown) => {
      try {
        const data = parsePayload(tripCancelSchema, payload)

        if (!data) {
          socketError(socket, 'Invalid trip:cancel payload')
          return
        }

        if (
          (data.cancelledBy === 'rider' && socket.data.userRole !== 'rider')
          || (data.cancelledBy === 'driver' && socket.data.userRole !== 'driver')
        ) {
          socketError(socket, 'CancelledBy does not match your role')
          return
        }

        await cancelTripWithNotify(data.tripId, socket.data.userId, data.reason)
      } catch (error) {
        console.error('[sockets:trip:cancel]', error)
        socketError(socket, error instanceof Error ? error.message : 'Failed to cancel trip')
      }
    })
  })
}
