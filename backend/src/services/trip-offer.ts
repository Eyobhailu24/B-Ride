import {
  DRIVER_OFFER_TIMEOUT_SECONDS,
  TRIP_OFFER_KEY_PREFIX,
} from '../lib/constants.js'
import { getIo, userRoom } from '../lib/io.js'
import { redis } from '../lib/redis.js'

type OfferRecord = {
  driverId: string
  expiresAt: string
}

const offerTimers = new Map<string, ReturnType<typeof setTimeout>>()

export function clearOfferTimer(tripId: string): void {
  const timer = offerTimers.get(tripId)

  if (timer) {
    clearTimeout(timer)
    offerTimers.delete(tripId)
  }
}

export async function clearActiveOffer(tripId: string): Promise<void> {
  clearOfferTimer(tripId)
  await redis.del(`${TRIP_OFFER_KEY_PREFIX}${tripId}`)
}

export async function getActiveOffer(tripId: string): Promise<OfferRecord | null> {
  const raw = await redis.get(`${TRIP_OFFER_KEY_PREFIX}${tripId}`)

  if (!raw) {
    return null
  }

  try {
    return JSON.parse(raw) as OfferRecord
  } catch {
    return null
  }
}

export async function setActiveOffer(
  tripId: string,
  driverId: string,
  onExpire: (tripId: string, driverId: string) => void,
): Promise<{ expiresAt: string; offerSeconds: number }> {
  const expiresAt = new Date(
    Date.now() + DRIVER_OFFER_TIMEOUT_SECONDS * 1000,
  ).toISOString()

  clearOfferTimer(tripId)

  await redis.set(
    `${TRIP_OFFER_KEY_PREFIX}${tripId}`,
    JSON.stringify({ driverId, expiresAt } satisfies OfferRecord),
    'EX',
    DRIVER_OFFER_TIMEOUT_SECONDS,
  )

  offerTimers.set(tripId, setTimeout(() => {
    void handleOfferExpiry(tripId, driverId, onExpire)
  }, DRIVER_OFFER_TIMEOUT_SECONDS * 1000))

  return {
    expiresAt,
    offerSeconds: DRIVER_OFFER_TIMEOUT_SECONDS,
  }
}

async function handleOfferExpiry(
  tripId: string,
  expectedDriverId: string,
  onExpire: (tripId: string, driverId: string) => void,
): Promise<void> {
  offerTimers.delete(tripId)

  const offer = await getActiveOffer(tripId)

  if (!offer || offer.driverId !== expectedDriverId) {
    return
  }

  getIo().to(userRoom(expectedDriverId)).emit('trip:offer:expired', { tripId })
  await clearActiveOffer(tripId)
  onExpire(tripId, expectedDriverId)
}
