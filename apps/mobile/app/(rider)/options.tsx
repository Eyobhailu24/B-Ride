import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Platform, Pressable, Text, View } from 'react-native'
import MapView, { PROVIDER_GOOGLE } from 'react-native-maps'
import Animated, { FadeIn } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { PlacePin } from '../../components/map/Markers'
import { RoutePolyline } from '../../components/map/RoutePolyline'
import { BottomSheet, Button, Card, ErrorText, SegmentedControl, Skeleton } from '../../components/ui'
import { useI18n } from '../../hooks/use-i18n'
import { useTrip } from '../../hooks/use-trip'
import { apiRequest } from '../../lib/api'
import { BISHOFTU_REGION } from '../../lib/constants'
import { formatDistanceKm, formatDurationMin } from '../../lib/geo'
import { edgePaddingForSheet, MAP_STYLE } from '../../lib/map-style'
import { useBookingStore } from '../../store/booking-store'
import type { RouteGeometry, Trip } from '../../types/trip'

type QuoteResponse = {
  distanceKm: number
  durationMin: number
  fares: Record<Trip['serviceTier'], number>
  polyline: RouteGeometry
}

const TIERS: Trip['serviceTier'][] = ['basic', 'economy', 'premium']

export default function RideOptionsScreen(): React.JSX.Element {
  const { t } = useI18n()
  const insets = useSafeAreaInsets()
  const mapRef = useRef<MapView>(null)
  const { requestTrip } = useTrip()

  const booking = useBookingStore()
  const setServiceTier = useBookingStore((state) => state.setServiceTier)
  const setPaymentMethod = useBookingStore((state) => state.setPaymentMethod)

  const [quote, setQuote] = useState<QuoteResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [booking_, setBooking_] = useState(false)

  const { pickupLat, pickupLng, dropLat, dropLng, serviceTier, paymentMethod } = booking

  useEffect(() => {
    let cancelled = false

    const loadQuote = async (): Promise<void> => {
      setLoading(true)
      setError(null)

      try {
        const response = await apiRequest<QuoteResponse>('/trips/quote', {
          method: 'POST',
          body: JSON.stringify({ pickupLat, pickupLng, dropLat, dropLng }),
        })

        if (cancelled) {
          return
        }

        setQuote(response)
      } catch (quoteError) {
        if (!cancelled) {
          setError(quoteError instanceof Error ? quoteError.message : t('requesting'))
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void loadQuote()

    return () => { cancelled = true }
  }, [dropLat, dropLng, pickupLat, pickupLng, t])

  // Frame the whole route above the sheet once it arrives.
  useEffect(() => {
    if (!quote) {
      return
    }

    mapRef.current?.fitToCoordinates(
      [
        { latitude: pickupLat, longitude: pickupLng },
        { latitude: dropLat, longitude: dropLng },
      ],
      { edgePadding: edgePaddingForSheet(360), animated: true },
    )
  }, [dropLat, dropLng, pickupLat, pickupLng, quote])

  const handleConfirm = useCallback(async (): Promise<void> => {
    setError(null)
    setBooking_(true)

    try {
      await requestTrip({
        pickupLat,
        pickupLng,
        pickupAddress: booking.pickupAddress ?? undefined,
        dropLat,
        dropLng,
        dropAddress: booking.dropAddress ?? undefined,
        serviceTier,
        paymentMethod,
      })

      router.replace('/(rider)/trip')
    } catch (tripError) {
      setError(tripError instanceof Error ? tripError.message : t('requesting'))
    } finally {
      setBooking_(false)
    }
  }, [
    booking.dropAddress,
    booking.pickupAddress,
    dropLat,
    dropLng,
    paymentMethod,
    pickupLat,
    pickupLng,
    requestTrip,
    serviceTier,
    t,
  ])

  return (
    <View className="flex-1 bg-surface">
      <MapView
        ref={mapRef}
        style={{ flex: 1 }}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        customMapStyle={MAP_STYLE}
        initialRegion={{ ...BISHOFTU_REGION, latitude: pickupLat, longitude: pickupLng }}
        showsMyLocationButton={false}
        showsCompass={false}
        toolbarEnabled={false}
      >
        <PlacePin
          identifier="pickup"
          variant="pickup"
          coordinate={{ latitude: pickupLat, longitude: pickupLng }}
        />
        <PlacePin
          identifier="dropoff"
          variant="dropoff"
          coordinate={{ latitude: dropLat, longitude: dropLng }}
        />
        <RoutePolyline polyline={quote?.polyline ?? null} strokeColor="#0D0D0D" strokeWidth={4} />
      </MapView>

      <Pressable
        accessibilityRole="button"
        onPress={() => { router.back() }}
        className="absolute left-5 h-10 w-10 items-center justify-center rounded-full bg-surface shadow-md"
        style={{ top: insets.top + 12 }}
      >
        <Ionicons name="arrow-back" size={20} color="#0D0D0D" />
      </Pressable>

      <BottomSheet snapPoints={[0.5, 0.78]}>
        <View className="gap-4 pt-1">
          {loading ? (
            <View className="gap-3">
              <Skeleton className="h-5 w-2/5" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </View>
          ) : null}

          <ErrorText message={error} />

          {quote ? (
            <Animated.View entering={FadeIn.duration(240)} className="gap-4">
              <View className="flex-row items-center gap-4">
                <View className="flex-row items-center gap-1.5">
                  <Ionicons name="navigate-outline" size={15} color="#6B6B73" />
                  <Text className="text-[13px] text-muted">
                    {formatDistanceKm(quote.distanceKm)}
                  </Text>
                </View>
                <View className="flex-row items-center gap-1.5">
                  <Ionicons name="time-outline" size={15} color="#6B6B73" />
                  <Text className="text-[13px] text-muted">
                    {formatDurationMin(quote.durationMin)} {t('minute')}
                  </Text>
                </View>
              </View>

              <View className="gap-2.5">
                {TIERS.map((tier) => (
                  <Card
                    key={tier}
                    selected={tier === serviceTier}
                    onPress={() => { setServiceTier(tier) }}
                  >
                    <View className="flex-row items-center gap-3">
                      <View className="h-11 w-11 items-center justify-center rounded-tile bg-surface-sunken">
                        <Ionicons
                          name={tier === 'basic' ? 'bicycle' : (tier === 'economy' ? 'car' : 'car-sport')}
                          size={20}
                          color="#0D0D0D"
                        />
                      </View>
                      <View className="flex-1">
                        <Text className="text-base font-bold text-ink">{t(tier)}</Text>
                        <Text className="text-[13px] text-muted">
                          {t(tier === 'basic'
                            ? 'tierBasicHint'
                            : (tier === 'economy' ? 'tierEconomyHint' : 'tierPremiumHint'))}
                        </Text>
                      </View>
                      <Text className="text-base font-black text-ink">
                        {t('fareValue', { amount: String(quote.fares[tier]) })}
                      </Text>
                    </View>
                  </Card>
                ))}
              </View>

              <SegmentedControl
                label={t('paymentMethod')}
                value={paymentMethod}
                onChange={setPaymentMethod}
                segments={[
                  { value: 'cash', label: t('cash') },
                  { value: 'telebirr', label: t('telebirr') },
                ]}
              />

              <Button
                label={t('confirmRide')}
                size="lg"
                loading={booking_}
                onPress={() => { void handleConfirm() }}
              />
            </Animated.View>
          ) : null}
        </View>
      </BottomSheet>
    </View>
  )
}
