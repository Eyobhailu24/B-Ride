import { FARE_CONFIG_KEY, FARE_CONFIG_TTL_SECONDS } from '../lib/constants.js'
import { redis } from '../lib/redis.js'
import type { ServiceTier } from '../types/service-tier.js'

export type FareConfig = {
  baseFare: number
  perKm: number
  minFare: number
  surgeMultiplier: number
  tierMultipliers: Record<ServiceTier, number>
}

export const DEFAULT_FARE_CONFIG: FareConfig = {
  baseFare: 20,
  perKm: 15,
  minFare: 30,
  surgeMultiplier: 1.0,
  tierMultipliers: {
    basic: 1.0,
    economy: 1.25,
    premium: 1.6,
  },
}

export async function getFareConfig(): Promise<FareConfig> {
  const raw = await redis.get(FARE_CONFIG_KEY)

  if (!raw) {
    return DEFAULT_FARE_CONFIG
  }

  try {
    const parsed = JSON.parse(raw) as Partial<FareConfig>
    return {
      ...DEFAULT_FARE_CONFIG,
      ...parsed,
      tierMultipliers: {
        ...DEFAULT_FARE_CONFIG.tierMultipliers,
        ...parsed.tierMultipliers,
      },
    }
  } catch {
    return DEFAULT_FARE_CONFIG
  }
}

export async function setFareConfig(config: FareConfig): Promise<void> {
  await redis.set(
    FARE_CONFIG_KEY,
    JSON.stringify(config),
    'EX',
    FARE_CONFIG_TTL_SECONDS,
  )
}

export async function seedFareConfigIfMissing(): Promise<void> {
  const exists = await redis.exists(FARE_CONFIG_KEY)

  if (!exists) {
    await setFareConfig(DEFAULT_FARE_CONFIG)
  }
}
