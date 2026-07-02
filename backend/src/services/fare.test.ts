import { after, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { calculateFareWithConfig } from './fare.js'
import type { FareConfig } from './fare-config.js'
import { redis } from '../lib/redis.js'

const config: FareConfig = {
  baseFare: 20,
  perKm: 15,
  minFare: 30,
  surgeMultiplier: 1,
  tierMultipliers: {
    basic: 1,
    economy: 1.25,
    premium: 1.6,
  },
}

describe('calculateFareWithConfig', () => {
  it('applies minimum fare for very short trips', () => {
    const fare = calculateFareWithConfig(0.2, 'basic', config)
    assert.equal(fare, 30)
  })

  it('applies tier multipliers correctly', () => {
    const basic = calculateFareWithConfig(10, 'basic', config)
    const economy = calculateFareWithConfig(10, 'economy', config)
    const premium = calculateFareWithConfig(10, 'premium', config)

    assert.equal(basic, 170)
    assert.equal(economy, 213)
    assert.equal(premium, 272)
  })

  it('respects surge multiplier from config', () => {
    const surged = calculateFareWithConfig(10, 'basic', {
      ...config,
      surgeMultiplier: 1.5,
    })

    assert.equal(surged, 255)
  })
})

after(() => {
  redis.disconnect()
})

