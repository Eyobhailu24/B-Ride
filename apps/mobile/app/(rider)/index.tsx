import { Ionicons } from '@expo/vector-icons'
import { router, useFocusEffect } from 'expo-router'
import { useCallback, useRef, useState } from 'react'
import { Platform, Pressable, Text, View } from 'react-native'
import MapView, { PROVIDER_GOOGLE } from 'react-native-maps'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ConnectionBanner } from '../../components/ConnectionBanner'
import { PlacePin, VehicleMarker } from '../../components/map/Markers'
import { BottomSheet, Card, ErrorText, ListRow } from '../../components/ui'
import { useI18n } from '../../hooks/use-i18n'
import { getCurrentCoordinates } from '../../hooks/use-location'
import { useNearbyDrivers } from '../../hooks/use-nearby-drivers'
import { BISHOFTU_REGION } from '../../lib/constants'
import { describeCoordinate, isUsableCoordinate, type Coordinates } from '../../lib/geo'
import { MAP_STYLE } from '../../lib/map-style'
import { useAuthStore } from '../../store/auth-store'
import { useBookingStore } from '../../store/booking-store'
import { useTripStore } from '../../store/trip-store'

export default function RiderHomeScreen(): React.JSX.Element {
  const { t } = useI18n()
  const insets = useSafeAreaInsets()
  const mapRef = useRef<MapView>(null)

  const user = useAuthStore((state) => state.user)
  const activeTrip = useTripStore((state) => state.activeTrip)

  const pickupLat = useBookingStore((state) => state.pickupLat)
  const pickupLng = useBookingStore((state) => state.pickupLng)
  const pickupAddress = useBookingStore((state) => state.pickupAddress)
  const setBooking = useBookingStore((state) => state.setBooking)
  const serviceTier = useBookingStore((state) => state.serviceTier)
  const paymentMethod = useBookingStore((state) => state.paymentMethod)

  const [error, setError] = useState<string | null>(null)
  const [locating, setLocating] = useState(false)

  const pickup: Coordinates = { lat: pickupLat, lng: pickupLng }
  const { drivers } = useNearbyDrivers(pickup, serviceTier, true)

  const applyPickup = useCallback(
    async (coords: Coordinates): Promise<void> => {
      const address = await describeCoordinate(coords)

      setBooking({
        pickupLat: coords.lat,
        pickupLng: coords.lng,
        pickupAddress: address,
        dropLat: useBookingStore.getState().dropLat,
        dropLng: useBookingStore.getState().dropLng,
        dropAddress: useBookingStore.getState().dropAddress,
        serviceTier,
        paymentMethod,
      })

      mapRef.current?.animateToRegion(
        { ...BISHOFTU_REGION, latitude: coords.lat, longitude: coords.lng },
        450,
      )
    },
    [paymentMethod, serviceTier, setBooking],
  )

  const locateMe = useCallback(async (): Promise<void> => {
    setError(null)
    setLocating(true)

    try {
      const coords = await getCurrentCoordinates()

      // A device with no fix reports 0,0. Passing that on produces an
      // unroutable quote, so surface it here instead.
      if (!isUsableCoordinate(coords)) {
        setError(t('couldNotGetLocation'))
        return
      }

      await applyPickup(coords)
    } finally {
      setLocating(false)
    }
  }, [applyPickup, t])

  // Re-centre on the rider whenever the tab regains focus.
  useFocusEffect(
    useCallback(() => {
      void locateMe()
    }, [locateMe]),
  )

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

        {drivers.map((driver) => (
          <VehicleMarker
            key={driver.driverId}
            identifier={driver.driverId}
            coordinate={{ latitude: driver.lat, longitude: driver.lng }}
            bearing={driver.bearing}
            vehicleType={driver.vehicleType}
          />
        ))}
      </MapView>

      <View
        className="absolute left-0 right-0"
        style={{ top: insets.top }}
        pointerEvents="box-none"
      >
        <ConnectionBanner />
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={() => { void locateMe() }}
        className="absolute right-5 h-11 w-11 items-center justify-center rounded-full bg-surface shadow-md"
        style={{ bottom: '38%' }}
      >
        <Ionicons
          name={locating ? 'ellipsis-horizontal' : 'locate'}
          size={20}
          color="#0D0D0D"
        />
      </Pressable>

      <BottomSheet snapPoints={[0.34, 0.7]}>
        <View className="gap-4 pt-1">
          <Text className="text-title font-black text-ink">
            {user?.name
              ? `${t('whereTo')}`
              : t('whereTo')}
          </Text>

          <Pressable
            accessibilityRole="button"
            onPress={() => { router.push('/(rider)/destination') }}
            className="flex-row items-center gap-3 rounded-tile bg-surface-sunken px-4 py-4"
          >
            <Ionicons name="search" size={19} color="#0D0D0D" />
            <Text className="flex-1 text-base font-medium text-muted">
              {t('setDestination')}
            </Text>
            <Ionicons name="chevron-forward" size={18} color="#9A9AA2" />
          </Pressable>

          <ErrorText message={error} />

          {activeTrip ? (
            <Card onPress={() => { router.push('/(rider)/trip') }}>
              <View className="flex-row items-center gap-3">
                <View className="h-10 w-10 items-center justify-center rounded-full bg-brand-100">
                  <Ionicons name="navigate" size={18} color="#15803D" />
                </View>
                <View className="flex-1">
                  <Text className="text-base font-semibold text-ink">
                    {t('activeTrip')}
                  </Text>
                  <Text className="text-[13px] text-muted">{t('statusRequested')}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#9A9AA2" />
              </View>
            </Card>
          ) : null}

          <View className="rounded-card border border-line">
            <View className="px-4">
              <ListRow
                icon="navigate-circle-outline"
                title={t('useCurrentLocation')}
                subtitle={pickupAddress ?? `${pickupLat.toFixed(4)}, ${pickupLng.toFixed(4)}`}
                onPress={() => { void locateMe() }}
              />
            </View>
          </View>
        </View>
      </BottomSheet>
    </View>
  )
}
