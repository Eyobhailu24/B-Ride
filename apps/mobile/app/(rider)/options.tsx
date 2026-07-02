import { router } from 'expo-router'
import { useEffect, useMemo, useState } from 'react'
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps'
import { ConnectionBanner } from '../../components/ConnectionBanner'
import { PrimaryButton } from '../../components/PrimaryButton'
import { RoutePolyline } from '../../components/map/RoutePolyline'
import { useI18n } from '../../hooks/use-i18n'
import { useTrip } from '../../hooks/use-trip'
import { apiRequest } from '../../lib/api'
import { useBookingStore } from '../../store/booking-store'
import type { RouteGeometry, Trip } from '../../types/trip'

type QuoteResponse = {
  distanceKm: number
  durationMin: number
  fares: Record<Trip['serviceTier'], number>
  polyline: RouteGeometry
}

const TIER_ORDER: Trip['serviceTier'][] = ['basic', 'economy', 'premium']

export default function RiderOptionsScreen(): React.JSX.Element {
  const { t } = useI18n()
  const { requestTrip } = useTrip()

  const booking = useBookingStore((state) => state)
  const setServiceTier = useBookingStore((state) => state.setServiceTier)

  const [quote, setQuote] = useState<QuoteResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const center = useMemo(() => ({
    latitude: booking.pickupLat,
    longitude: booking.pickupLng,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
  }), [booking.pickupLat, booking.pickupLng])

  useEffect(() => {
    let cancelled = false
    const run = async (): Promise<void> => {
      setLoading(true)
      setError(null)
      try {
        const response = await apiRequest<QuoteResponse>('/trips/quote', {
          method: 'POST',
          body: JSON.stringify({
            pickupLat: booking.pickupLat,
            pickupLng: booking.pickupLng,
            dropLat: booking.dropLat,
            dropLng: booking.dropLng,
          }),
        })
        if (!cancelled) {
          setQuote(response)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : t('requesting'))
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void run()

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [booking.pickupLat, booking.pickupLng, booking.dropLat, booking.dropLng])

  const handleConfirm = async (): Promise<void> => {
    if (!quote) return
    try {
      setError(null)
      setLoading(true)
      const trip = await requestTrip({
        pickupLat: booking.pickupLat,
        pickupLng: booking.pickupLng,
        dropLat: booking.dropLat,
        dropLng: booking.dropLng,
        paymentMethod: booking.paymentMethod,
        serviceTier: booking.serviceTier,
      })

      router.push('/(rider)/trip')
    } catch (err) {
      setError(err instanceof Error ? err.message : t('requesting'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <View style={styles.container}>
      <ConnectionBanner />

      <MapView
        style={styles.map}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        initialRegion={center}
      >
        <Marker
          coordinate={{ latitude: booking.pickupLat, longitude: booking.pickupLng }}
          title={t('pickup')}
          pinColor="#15803D"
        />
        <Marker
          coordinate={{ latitude: booking.dropLat, longitude: booking.dropLng }}
          title={t('dropoff')}
          pinColor="#DC2626"
        />
        <RoutePolyline polyline={quote?.polyline ?? null} />
      </MapView>

      <View style={styles.panel}>
        <Text style={styles.heading}>{t('rideOptions')}</Text>
        {quote ? (
          <>
            <Text style={styles.meta}>
              {t('distance')}: {quote.distanceKm.toFixed(1)} km
            </Text>
            <Text style={styles.meta}>
              {t('duration')}: {quote.durationMin.toFixed(0)} min
            </Text>
          </>
        ) : null}

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={styles.tierList}>
          {TIER_ORDER.map((tier) => {
            const isActive = booking.serviceTier === tier
            const fare = quote?.fares[tier]
            return (
              <Pressable
                key={tier}
                style={[styles.tierCard, isActive ? styles.tierCardActive : null]}
                onPress={() => { setServiceTier(tier) }}
              >
                <Text style={[styles.tierTitle, isActive ? styles.tierTitleActive : null]}>
                  {t(tier)}
                </Text>
                <Text style={styles.tierFare}>
                  {fare != null ? `${fare} ${t('etb')}` : '...'}
                </Text>
                <Text style={styles.tierHint}>
                  {tier === 'basic' ? t('tierBasicHint') : null}
                  {tier === 'economy' ? t('tierEconomyHint') : null}
                  {tier === 'premium' ? t('tierPremiumHint') : null}
                </Text>
              </Pressable>
            )
          })}
        </View>

        <PrimaryButton
          label={loading ? t('requesting') : t('confirmRide')}
          onPress={() => { void handleConfirm() }}
          disabled={loading || !quote}
        />

        <PrimaryButton
          label={t('back')}
          onPress={() => { router.back() }}
        />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  map: { flex: 1 },
  panel: {
    padding: 16,
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  heading: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  meta: { color: '#475569' },
  error: { color: '#DC2626' },
  tierList: { gap: 10 },
  tierCard: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    padding: 12,
    backgroundColor: '#FFFFFF',
    gap: 4,
  },
  tierCardActive: {
    borderColor: '#15803D',
    backgroundColor: '#DCFCE7',
  },
  tierTitle: { fontSize: 16, fontWeight: '900', color: '#0F172A' },
  tierTitleActive: { color: '#15803D' },
  tierFare: { fontSize: 20, fontWeight: '900', color: '#065F46' },
  tierHint: { color: '#475569', fontSize: 12 },
})

