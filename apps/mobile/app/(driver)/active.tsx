import { router } from 'expo-router'
import { useEffect } from 'react'
import { Platform, StyleSheet, Text, View } from 'react-native'
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps'
import { ConnectionBanner } from '../../components/ConnectionBanner'
import { PrimaryButton } from '../../components/PrimaryButton'
import { useI18n } from '../../hooks/use-i18n'
import {
  emitTripArrived,
  emitTripComplete,
  emitTripStart,
} from '../../lib/socket'
import { useTripStore } from '../../store/trip-store'
import { RoutePolyline } from '../../components/map/RoutePolyline'

export default function DriverActiveScreen(): React.JSX.Element {
  const { t } = useI18n()
  const activeTrip = useTripStore((state) => state.activeTrip)
  const clearTripState = useTripStore((state) => state.clearTripState)
  const driverLocation = useTripStore((state) => state.driverLocation)

  useEffect(() => {
    if (!activeTrip) {
      router.replace('/(driver)')
    }
  }, [activeTrip])

  if (!activeTrip) {
    return (
      <View style={styles.center}>
        <Text>{t('noActiveTrip')}</Text>
      </View>
    )
  }

  const finishTrip = (): void => {
    clearTripState()
    router.replace('/(driver)')
  }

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
        {driverLocation ? (
          <Marker
            coordinate={{ latitude: driverLocation.lat, longitude: driverLocation.lng }}
            title={t('driver')}
            pinColor="#2563EB"
            rotation={driverLocation.bearing}
          />
        ) : null}
      </MapView>

      <View style={styles.panel}>
        <Text style={styles.status}>{t('status')}: {activeTrip.status}</Text>
        <PrimaryButton label={t('arrivedAtPickup')} onPress={() => { emitTripArrived(activeTrip.id) }} />
        <PrimaryButton label={t('startTrip')} onPress={() => { emitTripStart(activeTrip.id) }} />
        <PrimaryButton
          label={t('completeTrip')}
          onPress={() => {
            emitTripComplete(activeTrip.id)
            finishTrip()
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
})
