import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { Platform, Pressable, Text, View } from 'react-native'
import MapView, { PROVIDER_GOOGLE } from 'react-native-maps'
import Animated, { FadeIn } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ConnectionBanner } from '../../components/ConnectionBanner'
import { VehicleMarker } from '../../components/map/Markers'
import { BottomSheet, Button, Card, ErrorText } from '../../components/ui'
import { useI18n } from '../../hooks/use-i18n'
import { getCurrentCoordinates, useLocationTracking } from '../../hooks/use-location'
import { apiRequest } from '../../lib/api'
import { BISHOFTU_REGION } from '../../lib/constants'
import { isUsableCoordinate } from '../../lib/geo'
import { MAP_STYLE } from '../../lib/map-style'
import { useAuthStore } from '../../store/auth-store'
import { useTripStore } from '../../store/trip-store'

type DriverProfile = {
  isApproved: boolean
  serviceTier: string | null
  plateNumber: string
  vehicleType: 'bajaj' | 'taxi' | 'car'
}

export default function DriverHomeScreen(): React.JSX.Element {
  const { t } = useI18n()
  const insets = useSafeAreaInsets()
  const user = useAuthStore((state) => state.user)
  const incomingTrip = useTripStore((state) => state.incomingTrip)
  const activeTrip = useTripStore((state) => state.activeTrip)

  const [isOnline, setIsOnline] = useState(false)
  const [profile, setProfile] = useState<DriverProfile | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const location = useLocationTracking(isOnline)

  useEffect(() => {
    if (incomingTrip) {
      router.push('/(driver)/incoming')
    }
  }, [incomingTrip])

  useEffect(() => {
    const loadProfile = async (): Promise<void> => {
      try {
        setProfile(await apiRequest<DriverProfile>('/drivers/profile'))
      } catch {
        // No vehicle registered yet — the sheet prompts for one.
        setProfile(null)
      }
    }

    void loadProfile()
  }, [])

  const toggleOnline = useCallback(async (): Promise<void> => {
    setError(null)
    setLoading(true)

    try {
      if (isOnline) {
        await apiRequest('/drivers/offline', { method: 'POST' })
        setIsOnline(false)
        return
      }

      const coords = await getCurrentCoordinates()

      if (!isUsableCoordinate(coords)) {
        setError(t('couldNotGetLocation'))
        return
      }

      await apiRequest('/drivers/online', {
        method: 'POST',
        body: JSON.stringify(coords),
      })
      setIsOnline(true)
    } catch (toggleError) {
      setError(toggleError instanceof Error ? toggleError.message : t('goOnline'))
    } finally {
      setLoading(false)
    }
  }, [isOnline, t])

  const hasVehicle = profile !== null
  const isApproved = profile?.isApproved ?? false

  return (
    <View className="flex-1 bg-surface">
      <MapView
        style={{ flex: 1 }}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        customMapStyle={MAP_STYLE}
        initialRegion={BISHOFTU_REGION}
        showsMyLocationButton={false}
        showsCompass={false}
        toolbarEnabled={false}
      >
        {location.lat !== null && location.lng !== null ? (
          <VehicleMarker
            identifier="self"
            coordinate={{ latitude: location.lat, longitude: location.lng }}
            bearing={location.bearing ?? 0}
            vehicleType={profile?.vehicleType ?? 'car'}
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

      {/* Online pill floats over the map, the way the status chip does in a
          driver app, so it stays visible at every sheet position. */}
      <Animated.View
        entering={FadeIn.duration(260)}
        className="absolute self-center"
        style={{ top: insets.top + 14 }}
      >
        <View
          className={[
            'flex-row items-center gap-2 rounded-full px-4 py-2 shadow-md',
            isOnline ? 'bg-brand-600' : 'bg-ink',
          ].join(' ')}
        >
          <View className={`h-2 w-2 rounded-full ${isOnline ? 'bg-white' : 'bg-muted-soft'}`} />
          <Text className="text-[13px] font-bold text-white">
            {isOnline ? t('online') : t('offline')}
          </Text>
        </View>
      </Animated.View>

      <BottomSheet snapPoints={[0.34, 0.66]}>
        <View className="gap-4 pt-1">
          <Text className="text-title font-black text-ink">
            {t('signedInAs', { phone: user?.phone?.replace('+251', '0') ?? '' })}
          </Text>

          <ErrorText message={error} />

          {!hasVehicle ? (
            <Card>
              <View className="gap-3">
                <View className="flex-row items-center gap-3">
                  <View className="h-10 w-10 items-center justify-center rounded-full bg-surface-sunken">
                    <Ionicons name="car-outline" size={19} color="#0D0D0D" />
                  </View>
                  <View className="flex-1">
                    <Text className="text-[15px] font-bold text-ink">{t('vehicle')}</Text>
                    <Text className="text-[13px] text-muted">{t('saveProfile')}</Text>
                  </View>
                </View>
                <Button
                  label={t('saveProfile')}
                  onPress={() => { router.push('/(driver)/vehicle') }}
                />
              </View>
            </Card>
          ) : null}

          {hasVehicle && !isApproved ? (
            <View className="flex-row items-center gap-2 rounded-tile bg-amber-50 px-3 py-3">
              <Ionicons name="time-outline" size={17} color="#B45309" />
              <Text className="flex-1 text-[13px] text-warning">
                {t('statusRequested')}
              </Text>
            </View>
          ) : null}

          {activeTrip ? (
            <Button
              label={t('activeTrip')}
              size="lg"
              onPress={() => { router.push('/(driver)/active') }}
            />
          ) : (
            <Button
              label={isOnline ? t('goOffline') : t('goOnline')}
              size="lg"
              variant={isOnline ? 'outline' : 'primary'}
              loading={loading}
              disabled={!hasVehicle || !isApproved}
              onPress={() => { void toggleOnline() }}
            />
          )}

          <Pressable
            accessibilityRole="button"
            onPress={() => { router.push('/(driver)/vehicle') }}
            className="flex-row items-center justify-between rounded-card border border-line px-4 py-3.5"
          >
            <View className="flex-row items-center gap-3">
              <Ionicons name="car-sport-outline" size={18} color="#0D0D0D" />
              <Text className="text-[15px] font-medium text-ink">{t('vehicle')}</Text>
            </View>
            <Text className="text-[13px] text-muted">{profile?.plateNumber ?? '—'}</Text>
          </Pressable>
        </View>
      </BottomSheet>
    </View>
  )
}
