import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps'
import { ConnectionBanner } from '../../components/ConnectionBanner'
import { LanguageToggle } from '../../components/LanguageToggle'
import { PrimaryButton } from '../../components/PrimaryButton'
import { getCurrentCoordinates, useLocationTracking } from '../../hooks/use-location'
import { useI18n } from '../../hooks/use-i18n'
import { apiRequest } from '../../lib/api'
import { getRefreshToken } from '../../lib/auth'
import { BISHOFTU_REGION } from '../../lib/constants'
import { useAuthStore } from '../../store/auth-store'
import { useTripStore } from '../../store/trip-store'

export default function DriverDashboardScreen(): React.JSX.Element {
  const { t } = useI18n()
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)
  const setAuth = useAuthStore((state) => state.setAuth)
  const incomingTrip = useTripStore((state) => state.incomingTrip)
  const [isOnline, setIsOnline] = useState(false)
  const [plateNumber, setPlateNumber] = useState('')
  const [vehicleType, setVehicleType] = useState<'bajaj' | 'taxi' | 'car'>('bajaj')
  const [vehicleMake, setVehicleMake] = useState('')
  const [vehicleModel, setVehicleModel] = useState('')
  const [vehicleColor, setVehicleColor] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const location = useLocationTracking(isOnline)

  useEffect(() => {
    if (incomingTrip) {
      router.push('/(driver)/incoming')
    }
  }, [incomingTrip])

  const saveProfile = async (): Promise<void> => {
    try {
      setLoading(true)
      setMessage(null)
      await apiRequest('/drivers/profile', {
        method: 'POST',
        body: JSON.stringify({
          vehicleType,
          plateNumber,
          vehicleMake: vehicleMake.trim() ? vehicleMake.trim() : undefined,
          vehicleModel: vehicleModel.trim() ? vehicleModel.trim() : undefined,
          vehicleColor: vehicleColor.trim() ? vehicleColor.trim() : undefined,
        }),
      })

      const refreshToken = await getRefreshToken()

      if (refreshToken && user) {
        const tokens = await apiRequest<{ accessToken: string; refreshToken: string }>(
          '/auth/refresh',
          {
            method: 'POST',
            body: JSON.stringify({ refreshToken }),
          },
        )
        await setAuth(tokens.accessToken, tokens.refreshToken, { ...user, role: 'driver' })
      }

      setMessage(t('saveProfile'))
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t('saveProfile'))
    } finally {
      setLoading(false)
    }
  }

  const toggleOnline = async (): Promise<void> => {
    try {
      setLoading(true)
      setMessage(null)

      if (isOnline) {
        await apiRequest('/drivers/offline', { method: 'POST' })
        setIsOnline(false)
        return
      }

      const coords = await getCurrentCoordinates()

      if (!coords) {
        setMessage(t('invalidPhone'))
        return
      }

      await apiRequest('/drivers/online', {
        method: 'POST',
        body: JSON.stringify(coords),
      })
      setIsOnline(true)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t('goOnline'))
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
        initialRegion={{
          latitude: location.lat ?? BISHOFTU_REGION.latitude,
          longitude: location.lng ?? BISHOFTU_REGION.longitude,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
      >
        {location.lat != null && location.lng != null ? (
          <Marker
            coordinate={{ latitude: location.lat, longitude: location.lng }}
            title={t('you')}
            pinColor="#2563EB"
            rotation={location.bearing}
          />
        ) : null}
      </MapView>

      <View style={styles.panel}>
        <LanguageToggle />
        <Text style={styles.heading}>{t('driverDashboard')}</Text>
        <Text style={styles.meta}>{t('signedInAs', { phone: user?.phone ?? '' })}</Text>

        <Text style={styles.sectionLabel}>{t('vehicleType')}</Text>
        <View style={styles.tierRow}>
          {(['bajaj', 'taxi', 'car'] as const).map((vt) => (
            <Pressable
              key={vt}
              style={[
                styles.tierButton,
                vehicleType === vt ? styles.tierButtonActive : null,
              ]}
              onPress={() => { setVehicleType(vt) }}
            >
              <Text style={[
                styles.tierButtonText,
                vehicleType === vt ? styles.tierButtonTextActive : null,
              ]}>
                {t(vt)}
              </Text>
            </Pressable>
          ))}
        </View>

        <TextInput
          style={styles.input}
          placeholder={t('plateNumber')}
          value={plateNumber}
          onChangeText={setPlateNumber}
        />

        <TextInput
          style={styles.input}
          placeholder={t('vehicleMake')}
          value={vehicleMake}
          onChangeText={setVehicleMake}
        />
        <TextInput
          style={styles.input}
          placeholder={t('vehicleModel')}
          value={vehicleModel}
          onChangeText={setVehicleModel}
        />
        <TextInput
          style={styles.input}
          placeholder={t('vehicleColor')}
          value={vehicleColor}
          onChangeText={setVehicleColor}
        />

        <PrimaryButton
          label={t('saveProfile')}
          onPress={() => { void saveProfile() }}
          disabled={loading || !plateNumber}
        />
        <PrimaryButton
          label={isOnline ? t('goOffline') : t('goOnline')}
          onPress={() => { void toggleOnline() }}
          disabled={loading}
        />

        {message ? <Text style={styles.message}>{message}</Text> : null}

        <PrimaryButton
          label={t('earnings')}
          onPress={() => { router.push('/(driver)/earnings') }}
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
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  heading: { fontSize: 22, fontWeight: '900', color: '#0F172A' },
  meta: { color: '#475569' },
  sectionLabel: { color: '#475569', fontSize: 14, fontWeight: '600' },
  tierRow: { flexDirection: 'row', gap: 10 },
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
  tierButtonText: { color: '#0F172A', fontWeight: '800' },
  tierButtonTextActive: { color: '#15803D' },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
  },
  message: {
    color: '#334155',
  },
})
