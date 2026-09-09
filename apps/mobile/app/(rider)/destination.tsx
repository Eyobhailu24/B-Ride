import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { useCallback, useRef, useState } from 'react'
import { Platform, Pressable, Text, View } from 'react-native'
import MapView, { PROVIDER_GOOGLE, type Region } from 'react-native-maps'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button } from '../../components/ui'
import { useI18n } from '../../hooks/use-i18n'
import { BISHOFTU_REGION } from '../../lib/constants'
import { describeCoordinate, formatCoordinate, isUsableCoordinate } from '../../lib/geo'
import { MAP_STYLE } from '../../lib/map-style'
import { useBookingStore } from '../../store/booking-store'

export default function DestinationScreen(): React.JSX.Element {
  const { t } = useI18n()
  const insets = useSafeAreaInsets()
  const mapRef = useRef<MapView>(null)

  const dropLat = useBookingStore((state) => state.dropLat)
  const dropLng = useBookingStore((state) => state.dropLng)
  const setBooking = useBookingStore((state) => state.setBooking)

  // The pin is fixed to the centre of the screen; the map moves beneath it.
  const centreRef = useRef({ lat: dropLat, lng: dropLng })
  const [address, setAddress] = useState<string | null>(null)
  const [resolving, setResolving] = useState(false)

  const handleRegionChangeComplete = useCallback(async (region: Region): Promise<void> => {
    centreRef.current = { lat: region.latitude, lng: region.longitude }

    setResolving(true)
    try {
      const label = await describeCoordinate(centreRef.current)
      setAddress(label)
    } finally {
      setResolving(false)
    }
  }, [])

  const handleConfirm = useCallback((): void => {
    const centre = centreRef.current

    if (!isUsableCoordinate(centre)) {
      return
    }

    const state = useBookingStore.getState()

    setBooking({
      pickupLat: state.pickupLat,
      pickupLng: state.pickupLng,
      pickupAddress: state.pickupAddress,
      dropLat: centre.lat,
      dropLng: centre.lng,
      dropAddress: address,
      serviceTier: state.serviceTier,
      paymentMethod: state.paymentMethod,
    })

    router.push('/(rider)/options')
  }, [address, setBooking])

  return (
    <View className="flex-1 bg-surface">
      <MapView
        ref={mapRef}
        style={{ flex: 1 }}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        customMapStyle={MAP_STYLE}
        initialRegion={{ ...BISHOFTU_REGION, latitude: dropLat, longitude: dropLng }}
        onRegionChangeComplete={(region) => { void handleRegionChangeComplete(region) }}
        showsMyLocationButton={false}
        showsCompass={false}
        toolbarEnabled={false}
      />

      {/* Centre pin, offset upward by half its height so the tip marks the point. */}
      <View className="absolute inset-0 items-center justify-center" pointerEvents="none">
        <View className="items-center" style={{ marginBottom: 28 }}>
          <View className="h-9 w-9 items-center justify-center rounded-full bg-ink shadow-lg">
            <Ionicons name="location" size={19} color="#FFFFFF" />
          </View>
          <View className="h-3 w-0.5 bg-ink" />
          <View className="h-1.5 w-1.5 rounded-full bg-ink" />
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={() => { router.back() }}
        className="absolute left-5 h-10 w-10 items-center justify-center rounded-full bg-surface shadow-md"
        style={{ top: insets.top + 12 }}
      >
        <Ionicons name="arrow-back" size={20} color="#0D0D0D" />
      </Pressable>

      <View
        className="absolute bottom-0 left-0 right-0 gap-4 rounded-t-sheet bg-surface px-5 pt-5 shadow-lg"
        style={{ paddingBottom: insets.bottom + 16 }}
      >
        <View className="gap-1">
          <Text className="text-[13px] font-medium text-muted">{t('dropoff')}</Text>
          <Text className="text-lg font-bold text-ink" numberOfLines={2}>
            {resolving
              ? t('locatingAddress')
              : (address ?? formatCoordinate(centreRef.current))}
          </Text>
          <Text className="text-[13px] text-muted">{t('moveMapToAdjust')}</Text>
        </View>

        <Button label={t('confirmDestination')} size="lg" onPress={handleConfirm} />
      </View>
    </View>
  )
}
