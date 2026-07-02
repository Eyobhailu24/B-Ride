import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { Platform, StyleSheet, Text, View } from 'react-native'
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps'
import { ConnectionBanner } from '../../components/ConnectionBanner'
import { PrimaryButton } from '../../components/PrimaryButton'
import { RoutePolyline } from '../../components/map/RoutePolyline'
import { useI18n } from '../../hooks/use-i18n'
import { useTrip } from '../../hooks/use-trip'
import { useTripStore } from '../../store/trip-store'

export default function RiderTripScreen(): React.JSX.Element {
  const { t } = useI18n()
  const { activeTrip, cancelTrip, initPayment } = useTrip()
  const driverInfo = useTripStore((state) => state.driverInfo)
  const driverLocation = useTripStore((state) => state.driverLocation)
  const noDriversMessage = useTripStore((state) => state.noDriversMessage)
  const [paying, setPaying] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!activeTrip) {
      router.replace('/(rider)')
    }
  }, [activeTrip])

  if (!activeTrip) {
    return (
      <View style={styles.center}>
        <Text>{t('noActiveTrip')}</Text>
      </View>
    )
  }

  const driverCoordinate = driverLocation
    ? { latitude: driverLocation.lat, longitude: driverLocation.lng }
    : (driverInfo
      ? { latitude: driverInfo.lat, longitude: driverInfo.lng }
      : null)

  const driverBearing = driverLocation?.bearing ?? 0

  const canPayOnline = activeTrip.paymentMethod !== 'cash'
    && activeTrip.paymentStatus === 'pending'
    && activeTrip.status === 'completed'

  return (
    <View style={styles.container}>
      <ConnectionBanner />

      <MapView
        style={styles.map}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        initialRegion={{
          latitude: activeTrip.pickupLat,
          longitude: activeTrip.pickupLng,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
      >
        <Marker
          coordinate={{ latitude: activeTrip.pickupLat, longitude: activeTrip.pickupLng }}
          title={t('pickup')}
          pinColor="#15803D"
        />
        <Marker
          coordinate={{ latitude: activeTrip.dropLat, longitude: activeTrip.dropLng }}
          title={t('dropoff')}
          pinColor="#DC2626"
        />
        <RoutePolyline polyline={activeTrip.routePolyline ?? null} />
        {driverCoordinate ? (
          <Marker
            coordinate={driverCoordinate}
            title={t('driver')}
            pinColor="#2563EB"
            rotation={driverBearing}
          />
        ) : null}
      </MapView>

      <View style={styles.panel}>
        <Text style={styles.status}>{t('status')}: {activeTrip.status}</Text>
        {noDriversMessage && activeTrip.status === 'requested' ? (
          <Text style={styles.warning}>{noDriversMessage}</Text>
        ) : null}
        {activeTrip.fare ? (
          <Text style={styles.meta}>{t('fareValue', { amount: String(activeTrip.fare) })}</Text>
        ) : null}
        <Text style={styles.meta}>
          {activeTrip.paymentStatus === 'paid' ? t('paymentPaid') : t('paymentPending')}
        </Text>
        {driverInfo ? (
          <Text style={styles.meta}>
            {t('driver')}: {driverInfo.driverName ?? t('driver')} · {driverInfo.vehicleType} · {driverInfo.plate}
          </Text>
        ) : null}

        {error ? <Text style={styles.error}>{error}</Text> : null}

        {canPayOnline ? (
          <PrimaryButton
            label={paying ? t('requesting') : t('payWithTelebirr')}
            onPress={() => {
              void initPayment(activeTrip.id)
                .catch((paymentError: unknown) => {
                  setError(paymentError instanceof Error ? paymentError.message : t('requesting'))
                })
                .finally(() => { setPaying(false) })
              setPaying(true)
            }}
            disabled={paying}
          />
        ) : null}

        <PrimaryButton
          label={t('cancelTrip')}
          onPress={() => {
            void cancelTrip(activeTrip.id, 'Cancelled by rider', 'rider').then(() => {
              router.replace('/(rider)')
            })
          }}
        />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  map: {
    flex: 1,
  },
  panel: {
    padding: 16,
    gap: 8,
    backgroundColor: '#FFFFFF',
  },
  status: {
    fontSize: 18,
    fontWeight: '700',
  },
  warning: {
    color: '#B45309',
    fontWeight: '600',
  },
  meta: {
    color: '#475569',
  },
  error: {
    color: '#DC2626',
  },
})
