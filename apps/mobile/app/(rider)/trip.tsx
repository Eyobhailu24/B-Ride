import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Linking, Platform, Text, View } from 'react-native'
import MapView, { PROVIDER_GOOGLE } from 'react-native-maps'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ConnectionBanner } from '../../components/ConnectionBanner'
import { PlacePin, VehicleMarker } from '../../components/map/Markers'
import { RoutePolyline } from '../../components/map/RoutePolyline'
import {
  Avatar,
  BottomSheet,
  Button,
  ErrorText,
  Rating,
  StatusStepper,
} from '../../components/ui'
import { useI18n } from '../../hooks/use-i18n'
import { useTrip } from '../../hooks/use-trip'
import { useTripLabels } from '../../hooks/use-trip-labels'
import { BISHOFTU_REGION } from '../../lib/constants'
import { MAP_STYLE } from '../../lib/map-style'
import { useTripStore } from '../../store/trip-store'

export default function RiderTripScreen(): React.JSX.Element {
  const { t } = useI18n()
  const insets = useSafeAreaInsets()
  const mapRef = useRef<MapView>(null)
  const { stepperLabels } = useTripLabels()
  const { activeTrip, cancelTrip, initPayment } = useTrip()

  const driverInfo = useTripStore((state) => state.driverInfo)
  const driverLocation = useTripStore((state) => state.driverLocation)
  const noDriversMessage = useTripStore((state) => state.noDriversMessage)

  const [error, setError] = useState<string | null>(null)
  const [cancelling, setCancelling] = useState(false)
  const [paying, setPaying] = useState(false)

  // Follow the driver as they move.
  useEffect(() => {
    if (!driverLocation) {
      return
    }

    mapRef.current?.animateToRegion(
      {
        ...BISHOFTU_REGION,
        latitude: driverLocation.lat,
        longitude: driverLocation.lng,
        latitudeDelta: 0.02,
        longitudeDelta: 0.02,
      },
      600,
    )
  }, [driverLocation])

  useEffect(() => {
    if (!activeTrip) {
      router.replace('/(rider)')
    }
  }, [activeTrip])

  const handleCancel = useCallback(async (): Promise<void> => {
    if (!activeTrip) {
      return
    }

    setError(null)
    setCancelling(true)

    try {
      await cancelTrip(activeTrip.id, 'Cancelled by rider', 'rider')
      router.replace('/(rider)')
    } catch (cancelError) {
      setError(cancelError instanceof Error ? cancelError.message : t('cancelTrip'))
    } finally {
      setCancelling(false)
    }
  }, [activeTrip, cancelTrip, t])

  const handlePay = useCallback(async (): Promise<void> => {
    if (!activeTrip) {
      return
    }

    setError(null)
    setPaying(true)

    try {
      await initPayment(activeTrip.id)
    } catch (payError) {
      setError(payError instanceof Error ? payError.message : t('payWithTelebirr'))
    } finally {
      setPaying(false)
    }
  }, [activeTrip, initPayment, t])

  if (!activeTrip) {
    return (
      <View className="flex-1 items-center justify-center bg-surface">
        <Text className="text-base text-muted">{t('noActiveTrip')}</Text>
      </View>
    )
  }

  const canCancel = ['requested', 'accepted', 'driver_arrived'].includes(activeTrip.status)
  const needsPayment = activeTrip.status === 'completed'
    && activeTrip.paymentStatus !== 'paid'
    && activeTrip.paymentMethod !== 'cash'

  return (
    <View className="flex-1 bg-surface">
      <MapView
        ref={mapRef}
        style={{ flex: 1 }}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        customMapStyle={MAP_STYLE}
        initialRegion={{
          ...BISHOFTU_REGION,
          latitude: activeTrip.pickupLat,
          longitude: activeTrip.pickupLng,
        }}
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

        {driverLocation ? (
          <VehicleMarker
            identifier="driver"
            coordinate={{ latitude: driverLocation.lat, longitude: driverLocation.lng }}
            bearing={driverLocation.bearing}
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

      <BottomSheet snapPoints={[0.42, 0.75]}>
        <View className="gap-5 pt-1">
          <StatusStepper status={activeTrip.status} labels={stepperLabels} />

          {noDriversMessage ? (
            <View className="rounded-tile bg-amber-50 px-3 py-2.5">
              <Text className="text-[13px] text-warning">{noDriversMessage}</Text>
            </View>
          ) : null}

          <ErrorText message={error} />

          {driverInfo ? (
            <View className="flex-row items-center gap-3 rounded-card border border-line p-4">
              <Avatar name={driverInfo.driverName} size="md" />

              <View className="flex-1 gap-0.5">
                <Text className="text-base font-bold text-ink">
                  {driverInfo.driverName ?? t('driver')}
                </Text>
                <View className="flex-row items-center gap-2">
                  <Rating value={5} />
                  <Text className="text-[13px] text-muted">·</Text>
                  <Text className="text-[13px] text-muted">{driverInfo.plate}</Text>
                </View>
              </View>

              <View
                className="h-10 w-10 items-center justify-center rounded-full bg-surface-sunken"
                onTouchEnd={() => { void Linking.openURL('tel:') }}
              >
                <Ionicons name="call" size={17} color="#0D0D0D" />
              </View>
            </View>
          ) : null}

          <View className="gap-3 rounded-card bg-surface-muted p-4">
            <View className="flex-row items-center justify-between">
              <Text className="text-[14px] text-muted">{t('fare')}</Text>
              <Text className="text-base font-black text-ink">
                {activeTrip.fare === null
                  ? '—'
                  : t('fareValue', { amount: String(activeTrip.fare) })}
              </Text>
            </View>
            <View className="flex-row items-center justify-between">
              <Text className="text-[14px] text-muted">{t('paymentMethod')}</Text>
              <Text className="text-[14px] font-semibold text-ink">
                {activeTrip.paymentMethod === 'cash' ? t('cash') : t('telebirr')}
              </Text>
            </View>
          </View>

          {needsPayment ? (
            <Button
              label={t('payWithTelebirr')}
              size="lg"
              loading={paying}
              onPress={() => { void handlePay() }}
            />
          ) : null}

          {activeTrip.status === 'completed' ? (
            <Button
              label={t('tripSummary')}
              variant="secondary"
              onPress={() => { router.replace('/(rider)/summary') }}
            />
          ) : null}

          {canCancel ? (
            <Button
              label={t('cancelTrip')}
              variant="ghost"
              loading={cancelling}
              onPress={() => { void handleCancel() }}
            />
          ) : null}
        </View>
      </BottomSheet>
    </View>
  )
}
