import type { FareConfig } from './fare-config.js'
import { DEFAULT_FARE_CONFIG, getFareConfig } from './fare-config.js'
import type { ServiceTier } from '../types/service-tier.js'

export const TIER_MULTIPLIERS = DEFAULT_FARE_CONFIG.tierMultipliers

export function calculateFareWithConfig(
  distanceKm: number,
  serviceTier: ServiceTier,
  config: FareConfig,
): number {
  const tierMultiplier = config.tierMultipliers[serviceTier]
  const raw = config.baseFare + distanceKm * config.perKm
  const surged = raw * config.surgeMultiplier * tierMultiplier
  return Math.max(config.minFare, Math.round(surged))
}

export async function calculateFare(
  distanceKm: number,
  serviceTier: ServiceTier = 'basic',
  surgeMultiplier?: number,
): Promise<number> {
  const config = await getFareConfig()
  const effectiveConfig = surgeMultiplier !== undefined
    ? { ...config, surgeMultiplier }
    : config

  return calculateFareWithConfig(distanceKm, serviceTier, effectiveConfig)
}

export async function calculateAllTierFares(
  distanceKm: number,
  surgeMultiplier?: number,
): Promise<Record<ServiceTier, number>> {
  const config = await getFareConfig()
  const effectiveConfig = surgeMultiplier !== undefined
    ? { ...config, surgeMultiplier }
    : config

  return {
    basic: calculateFareWithConfig(distanceKm, 'basic', effectiveConfig),
    economy: calculateFareWithConfig(distanceKm, 'economy', effectiveConfig),
    premium: calculateFareWithConfig(distanceKm, 'premium', effectiveConfig),
  }
}
