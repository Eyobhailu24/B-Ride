import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { Platform, Text, View } from 'react-native'
import MapView, { PROVIDER_GOOGLE } from 'react-native-maps'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ConnectionBanner } from '../../components/ConnectionBanner'
import { PlacePin, VehicleMarker } from '../../components/map/Markers'
import { RoutePolyline } from '../../components/map/RoutePolyline'
import { BottomSheet, Button, ErrorText, StatusStepper } from '../../components/ui'
import { useI18n } from '../../hooks/use-i18n'
import { useLocationTracking } from '../../hooks/use-location'
import { useTrip } from '../../hooks/use-trip'
import { useTripLabels } from '../../hooks/use-trip-labels'
import { BISHOFTU_REGION } from '../../lib/constants'
import { formatDistanceKm } from '../../lib/geo'
import { MAP_STYLE } from '../../lib/map-style'
import { emitTripArrived, emitTripComplete, emitTripStart } from '../../lib/socket'
import { useTripStore } from '../../store/trip-store'
import type { TripStatus } from '../../types/trip'

/**
 * Exactly one action is valid at each point in the lifecycle. The previous
 * screen showed all three at once, so a driver could complete a trip that had
 * never been started.
 */
function nextActionFor(status: TripStatus): {
  labelKey: 'arrivedAtPickup' | 'startTrip' | 'completeTrip'
  emit: (tripId: string) => void
  nextStatus: TripStatus
} | null {
  switch (status) {
    case 'accepted':
      return { labelKey: 'arrivedAtPickup', emit: emitTripArrived, nextStatus: 'driver_arrived' }
    case 'driver_arrived':
      return { labelKey: 'startTrip', emit: emitTripStart, nextStatus: 'in_progress' }
    case 'in_progress':
      return { labelKey: 'completeTrip', emit: emitTripComplete, nextStatus: 'completed' }
    default:
      return null
  }
}

export default function DriverActiveScreen(): React.JSX.Element {
  const { t } = useI18n()
  const insets = useSafeAreaInsets()
  const { stepperLabels } = useTripLabels()
  const { activeTrip } = useTrip()
  const updateTripStatus = useTripStore((state) => state.updateTripStatus)
  const clearTripState = useTripStore((state) => state.clearTripState)

  const [error, setError] = useState<string | null>(null)
  const location = useLocationTracking(true)

  useEffect(() => {
    if (!activeTrip) {
      router.replace('/(driver)')
    }
  }, [activeTrip])

  const handleAdvance = useCallback((): void => {
    if (!activeTrip) {
      return
    }

    const action = nextActionFor(activeTrip.status)

    if (!action) {
      return
    }

    setError(null)

    try {
      action.emit(activeTrip.id)
      updateTripStatus(action.nextStatus)
    } catch (advanceError) {
      setError(advanceError instanceof Error ? advanceError.message : t('retry'))
    }
  }, [activeTrip, t, updateTripStatus])

  const handleFinish = useCallback((): void => {
    clearTripState()
    router.replace('/(driver)')
  }, [clearTripState])

  if (!activeTrip) {
    return (
      <View className="flex-1 items-center justify-center bg-surface">
        <Text className="text-base text-muted">{t('noActiveTrip')}</Text>
      </View>
    )
  }

  const action = nextActionFor(activeTrip.status)
  const isHeadingToPickup = activeTrip.status === 'accepted'
  const target = isHeadingToPickup
    ? { latitude: activeTrip.pickupLat, longitude: activeTrip.pickupLng }
    : { latitude: activeTrip.dropLat, longitude: activeTrip.dropLng }

  return (
    <View className="flex-1 bg-surface">
      <MapView
        style={{ flex: 1 }}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        customMapStyle={MAP_STYLE}
        initialRegion={{ ...BISHOFTU_REGION, ...target }}
        showsMyLocationButton={false}
        showsCompass={false}
        toolbarEnabled={false}
      >
        <PlacePin
          identifier="pickup"
          variant="pickup"
          coordinate={{ latitude: activeTrip.pickupLat, longitude: activeTrip.pickupLng }}
        />
        <PlacePin
          identifier="dropoff"
          variant="dropoff"
          coordinate={{ latitude: activeTrip.dropLat, longitude: activeTrip.dropLng }}
        />
        <RoutePolyline
          polyline={activeTrip.routePolyline}
          strokeColor="#0D0D0D"
          strokeWidth={4}
        />

        {location.lat !== null && location.lng !== null ? (
          <VehicleMarker
            identifier="self"
            coordinate={{ latitude: location.lat, longitude: location.lng }}
            bearing={location.bearing ?? 0}
            vehicleType="car"
          />
        ) : null}
      </MapView>

      <View
        className="absolute left-0 right-0"
        style={{ top: insets.top }}
        pointerEvents="box-none"
      >
        <ConnectionBanner />
      </View>

      <BottomSheet snapPoints={[0.36, 0.66]}>
        <View className="gap-5 pt-1">
          <StatusStepper status={activeTrip.status} labels={stepperLabels} />

          <ErrorText message={error} />

          <View className="gap-3">
            <View className="flex-row items-start gap-3">
              <View className="mt-1 h-2.5 w-2.5 rounded-full bg-brand-600" />
              <View className="flex-1">
                <Text className="text-[12px] font-medium text-muted">{t('pickup')}</Text>
                <Text numberOfLines={2} className="text-[15px] font-semibold text-ink">
                  {activeTrip.pickupAddress
                    ?? `${activeTrip.pickupLat.toFixed(4)}, ${activeTrip.pickupLng.toFixed(4)}`}
                </Text>
              </View>
            </View>

            <View className="flex-row items-start gap-3">
              <View className="mt-1 h-2.5 w-2.5 rounded-[2px] bg-ink" />
              <View className="flex-1">
                <Text className="text-[12px] font-medium text-muted">{t('dropoff')}</Text>
                <Text numberOfLines={2} className="text-[15px] font-semibold text-ink">
                  {activeTrip.dropAddress
                    ?? `${activeTrip.dropLat.toFixed(4)}, ${activeTrip.dropLng.toFixed(4)}`}
                </Text>
              </View>
            </View>
          </View>

          <View className="flex-row items-center justify-between rounded-card bg-surface-muted p-4">
            <View className="flex-row items-center gap-1.5">
              <Ionicons name="navigate-outline" size={15} color="#6B6B73" />
              <Text className="text-[13px] text-muted">
                {activeTrip.distanceKm === null ? '—' : formatDistanceKm(activeTrip.distanceKm)}
              </Text>
            </View>
            <Text className="text-lg font-black text-ink">
              {activeTrip.fare === null
                ? '—'
                : t('fareValue', { amount: String(activeTrip.fare) })}
            </Text>
          </View>

          {action ? (
            <Button label={t(action.labelKey)} size="lg" onPress={handleAdvance} />
          ) : (
            <Button label={t('back')} size="lg" onPress={handleFinish} />
          )}
        </View>
      </BottomSheet>
    </View>
  )
}
