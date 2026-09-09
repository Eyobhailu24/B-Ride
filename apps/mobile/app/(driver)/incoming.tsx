import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { useCallback, useEffect } from 'react'
import { Platform, Text, View } from 'react-native'
import MapView, { PROVIDER_GOOGLE } from 'react-native-maps'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ConnectionBanner } from '../../components/ConnectionBanner'
import { OfferCountdown } from '../../components/driver/OfferCountdown'
import { SlideToAccept } from '../../components/driver/SlideToAccept'
import { PlacePin } from '../../components/map/Markers'
import { RoutePolyline } from '../../components/map/RoutePolyline'
import { Button } from '../../components/ui'
import { useI18n } from '../../hooks/use-i18n'
import { formatDistanceKm, formatDurationMin } from '../../lib/geo'
import { BISHOFTU_REGION } from '../../lib/constants'
import { MAP_STYLE } from '../../lib/map-style'
import { emitTripAccept, emitTripReject, joinTripRoom } from '../../lib/socket'
import { useAuthStore } from '../../store/auth-store'
import { useTripStore } from '../../store/trip-store'

export default function DriverIncomingScreen(): React.JSX.Element {
  const { t } = useI18n()
  const insets = useSafeAreaInsets()
  const user = useAuthStore((state) => state.user)
  const incomingTrip = useTripStore((state) => state.incomingTrip)
  const incomingOffer = useTripStore((state) => state.incomingOffer)
  const setActiveTrip = useTripStore((state) => state.setActiveTrip)
  const setIncomingTrip = useTripStore((state) => state.setIncomingTrip)
  const clearIncomingOffer = useTripStore((state) => state.clearIncomingOffer)

  useEffect(() => {
    if (!incomingTrip) {
      router.replace('/(driver)')
    }
  }, [incomingTrip])

  const dismiss = useCallback((): void => {
    setIncomingTrip(null)
    clearIncomingOffer()
    router.replace('/(driver)')
  }, [clearIncomingOffer, setIncomingTrip])

  const handleAccept = useCallback((): void => {
    if (!incomingTrip || !user) {
      return
    }

    emitTripAccept(incomingTrip.id, user.id)
    setActiveTrip({ ...incomingTrip, status: 'accepted', driverId: user.id })
    setIncomingTrip(null)
    clearIncomingOffer()
    joinTripRoom(incomingTrip.id)
    router.replace('/(driver)/active')
  }, [clearIncomingOffer, incomingTrip, setActiveTrip, setIncomingTrip, user])

  const handleReject = useCallback((): void => {
    if (!incomingTrip || !user) {
      return
    }

    emitTripReject(incomingTrip.id, user.id)
    dismiss()
  }, [dismiss, incomingTrip, user])

  if (!incomingTrip || !user) {
    return (
      <View className="flex-1 items-center justify-center bg-surface">
        <Text className="text-base text-muted">{t('noActiveTrip')}</Text>
      </View>
    )
  }

  const polyline = incomingOffer?.polyline ?? incomingTrip.routePolyline ?? null

  return (
    <View className="flex-1 bg-surface">
      <MapView
        style={{ flex: 1 }}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        customMapStyle={MAP_STYLE}
        initialRegion={{
          ...BISHOFTU_REGION,
          latitude: incomingTrip.pickupLat,
          longitude: incomingTrip.pickupLng,
        }}
        showsMyLocationButton={false}
        showsCompass={false}
        toolbarEnabled={false}
      >
        <PlacePin
          identifier="pickup"
          variant="pickup"
          coordinate={{ latitude: incomingTrip.pickupLat, longitude: incomingTrip.pickupLng }}
        />
        <PlacePin
          identifier="dropoff"
          variant="dropoff"
          coordinate={{ latitude: incomingTrip.dropLat, longitude: incomingTrip.dropLng }}
        />
        <RoutePolyline polyline={polyline} strokeColor="#0D0D0D" strokeWidth={4} />
      </MapView>

      <View
        className="absolute left-0 right-0"
        style={{ top: insets.top }}
        pointerEvents="box-none"
      >
        <ConnectionBanner />
      </View>

      <View
        className="absolute bottom-0 left-0 right-0 gap-5 rounded-t-sheet bg-surface px-5 pt-5 shadow-lg"
        style={{ paddingBottom: insets.bottom + 16 }}
      >
        <OfferCountdown
          expiresAt={incomingOffer?.expiresAt ?? null}
          offerSeconds={incomingOffer?.offerSeconds ?? null}
          label={t('offerExpiresIn')}
          onTimeUp={dismiss}
        />

        <View className="flex-row items-center justify-between">
          <Text className="text-3xl font-black text-ink">
            {incomingTrip.fare === null
              ? '—'
              : t('fareValue', { amount: String(incomingTrip.fare) })}
          </Text>
          <View className="rounded-full bg-surface-sunken px-3 py-1.5">
            <Text className="text-[13px] font-semibold text-ink">
              {t(incomingTrip.serviceTier)}
            </Text>
          </View>
        </View>

        <View className="gap-3">
          <View className="flex-row items-start gap-3">
            <View className="mt-1 h-2.5 w-2.5 rounded-full bg-brand-600" />
            <View className="flex-1">
              <Text className="text-[12px] font-medium text-muted">{t('pickup')}</Text>
              <Text numberOfLines={1} className="text-[15px] font-semibold text-ink">
                {incomingTrip.pickupAddress
                  ?? `${incomingTrip.pickupLat.toFixed(4)}, ${incomingTrip.pickupLng.toFixed(4)}`}
              </Text>
            </View>
          </View>

          <View className="flex-row items-start gap-3">
            <View className="mt-1 h-2.5 w-2.5 rounded-[2px] bg-ink" />
            <View className="flex-1">
              <Text className="text-[12px] font-medium text-muted">{t('dropoff')}</Text>
              <Text numberOfLines={1} className="text-[15px] font-semibold text-ink">
                {incomingTrip.dropAddress
                  ?? `${incomingTrip.dropLat.toFixed(4)}, ${incomingTrip.dropLng.toFixed(4)}`}
              </Text>
            </View>
          </View>
        </View>

        <View className="flex-row items-center gap-4">
          {incomingTrip.distanceKm === null ? null : (
            <View className="flex-row items-center gap-1.5">
              <Ionicons name="navigate-outline" size={15} color="#6B6B73" />
              <Text className="text-[13px] text-muted">
                {formatDistanceKm(incomingTrip.distanceKm)}
              </Text>
            </View>
          )}
          {incomingTrip.durationMin === null ? null : (
            <View className="flex-row items-center gap-1.5">
              <Ionicons name="time-outline" size={15} color="#6B6B73" />
              <Text className="text-[13px] text-muted">
                {formatDurationMin(incomingTrip.durationMin)} {t('minute')}
              </Text>
            </View>
          )}
        </View>

        <SlideToAccept label={t('slideToAccept')} onAccept={handleAccept} />

        <Button label={t('decline')} variant="ghost" onPress={handleReject} />
      </View>
    </View>
  )
}
