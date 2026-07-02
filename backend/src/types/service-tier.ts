export const SERVICE_TIERS = ['basic', 'economy', 'premium'] as const

export type ServiceTier = (typeof SERVICE_TIERS)[number]
