import { router } from 'expo-router'
import { useState } from 'react'
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps'
import { ConnectionBanner } from '../../components/ConnectionBanner'
import { LanguageToggle } from '../../components/LanguageToggle'
import { PrimaryButton } from '../../components/PrimaryButton'
import { getCurrentCoordinates } from '../../hooks/use-location'
import { useI18n } from '../../hooks/use-i18n'
import { useNearbyDrivers } from '../../hooks/use-nearby-drivers'
import { BISHOFTU_REGION } from '../../lib/constants'
import { useAuthStore } from '../../store/auth-store'
import { useBookingStore } from '../../store/booking-store'
import type { Trip } from '../../types/trip'

export default function RiderHomeScreen(): React.JSX.Element {
  const { t } = useI18n()
  const logout = useAuthStore((state) => state.logout)
  const [pickup, setPickup] = useState(BISHOFTU_REGION)
  const [dropoff, setDropoff] = useState({
    latitude: 8.7622,
    longitude: 38.9884,
  })
  const [serviceTier, setServiceTier] = useState<Trip['serviceTier']>('basic')
  const [paymentMethod, setPaymentMethod] = useState<Trip['paymentMethod']>('cash')
  const setBooking = useBookingStore((state) => state.setBooking)

  const [error, setError] = useState<string | null>(null)

  const { drivers } = useNearbyDrivers(
    { lat: pickup.latitude, lng: pickup.longitude },
    serviceTier,
    true,
  )

  const handleUseCurrentLocation = async (): Promise<void> => {
    const coords = await getCurrentCoordinates()

    if (!coords) {
      setError(t('invalidPhone'))
      return
    }

    setPickup({
      ...BISHOFTU_REGION,
      latitude: coords.lat,
      longitude: coords.lng,
    })
    setError(null)
  }

  const handleContinueToOptions = (): void => {
    setError(null)
    setBooking({
      pickupLat: pickup.latitude,
      pickupLng: pickup.longitude,
      dropLat: dropoff.latitude,
      dropLng: dropoff.longitude,
      serviceTier,
      paymentMethod,
    })
    router.push('/(rider)/options')
  }

  return (
    <View style={styles.container}>
      <ConnectionBanner />

      <MapView
        style={styles.map}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        initialRegion={{
          latitude: pickup.latitude,
          longitude: pickup.longitude,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
      >
        <Marker coordinate={pickup} title={t('pickup')} pinColor="#15803D" />
        <Marker coordinate={dropoff} title={t('dropoff')} pinColor="#DC2626" />
        {drivers.map((driver) => {
          const pinColor = driver.serviceTier === 'basic'
            ? '#15803D'
            : (driver.serviceTier === 'economy' ? '#D97706' : '#2563EB')

          return (
            <Marker
              key={driver.driverId}
              coordinate={{ latitude: driver.lat, longitude: driver.lng }}
              pinColor={pinColor}
              rotation={driver.bearing}
              title={driver.vehicleType}
            />
          )
        })}
      </MapView>

      <View style={styles.panel}>
        <LanguageToggle />
        <Text style={styles.heading}>{t('whereTo')}</Text>
        <Text style={styles.meta}>
          {t('pickup')}: {pickup.latitude.toFixed(4)}, {pickup.longitude.toFixed(4)}
        </Text>
        <Text style={styles.meta}>
          {t('dropoff')}: {dropoff.latitude.toFixed(4)}, {dropoff.longitude.toFixed(4)}
        </Text>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <PrimaryButton
          label={t('useCurrentLocation')}
          onPress={() => { void handleUseCurrentLocation() }}
        />

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{t('serviceTier')}</Text>
          <View style={styles.tierRow}>
            {(['basic', 'economy', 'premium'] as const).map((tier) => (
              <Pressable
                key={tier}
                style={[
                  styles.tierButton,
                  serviceTier === tier ? styles.tierButtonActive : null,
                ]}
                onPress={() => { setServiceTier(tier) }}
              >
                <Text style={[
                  styles.tierButtonText,
                  serviceTier === tier ? styles.tierButtonTextActive : null,
                ]}>
                  {t(tier)}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{t('paymentMethod')}</Text>
          <View style={styles.tierRow}>
            <Pressable
              style={[styles.tierButton, paymentMethod === 'cash' ? styles.tierButtonActive : null]}
              onPress={() => { setPaymentMethod('cash') }}
            >
              <Text style={[
                styles.tierButtonText,
                paymentMethod === 'cash' ? styles.tierButtonTextActive : null,
              ]}>
                {t('cash')}
              </Text>
            </Pressable>
            <Pressable
              style={[styles.tierButton, paymentMethod === 'telebirr' ? styles.tierButtonActive : null]}
              onPress={() => { setPaymentMethod('telebirr') }}
            >
              <Text style={[
                styles.tierButtonText,
                paymentMethod === 'telebirr' ? styles.tierButtonTextActive : null,
              ]}>
                {t('telebirr')}
              </Text>
            </Pressable>
          </View>
        </View>

        <PrimaryButton
          label={t('bookRide')}
          onPress={() => { handleContinueToOptions() }}
        />
        <PrimaryButton
          label={t('tripHistory')}
          onPress={() => { router.push('/(rider)/history') }}
        />
        <PrimaryButton
          label={t('profile')}
          onPress={() => { router.push('/(shared)/profile') }}
        />
        <PrimaryButton
          label={t('logout')}
          onPress={() => { void logout().then(() => { router.replace('/(auth)/phone') }) }}
        />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  map: {
    flex: 1,
  },
  panel: {
    padding: 16,
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  section: {
    gap: 6,
  },
  sectionLabel: {
    color: '#475569',
    fontSize: 14,
    fontWeight: '600',
  },
  tierRow: {
    flexDirection: 'row',
    gap: 10,
  },
  tierButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  tierButtonActive: {
    borderColor: '#15803D',
    backgroundColor: '#DCFCE7',
  },
  tierButtonText: {
    color: '#0F172A',
    fontWeight: '800',
  },
  tierButtonTextActive: {
    color: '#15803D',
  },
  heading: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },
  meta: {
    color: '#475569',
  },
  error: {
    color: '#DC2626',
  },
})
