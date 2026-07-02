import { router } from 'expo-router'
import { useEffect } from 'react'
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps'
import { ConnectionBanner } from '../../components/ConnectionBanner'
import { OfferCountdown } from '../../components/driver/OfferCountdown'
import { SlideToAccept } from '../../components/driver/SlideToAccept'
import { PrimaryButton } from '../../components/PrimaryButton'
import { RoutePolyline } from '../../components/map/RoutePolyline'
import { useI18n } from '../../hooks/use-i18n'
import {
  emitTripAccept,
  emitTripReject,
  joinTripRoom,
} from '../../lib/socket'
import { useAuthStore } from '../../store/auth-store'
import { useTripStore } from '../../store/trip-store'

export default function DriverIncomingScreen(): React.JSX.Element {
  const { t } = useI18n()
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

  const polyline = incomingOffer?.polyline ?? incomingTrip?.routePolyline ?? null

  if (!incomingTrip || !user) {
    return (
      <View style={styles.center}>
        <Text>{t('noActiveTrip')}</Text>
      </View>
    )
  }

  const handleTimeUp = (): void => {
    // Server auto-declines; we just dismiss the UI.
    setIncomingTrip(null)
    clearIncomingOffer()
    router.replace('/(driver)')
  }

  const handleAccept = (): void => {
    emitTripAccept(incomingTrip.id, user.id)
    setActiveTrip({ ...incomingTrip, status: 'accepted', driverId: user.id })
    setIncomingTrip(null)
    clearIncomingOffer()
    joinTripRoom(incomingTrip.id)
    router.replace('/(driver)/active')
  }

  const handleReject = (): void => {
    emitTripReject(incomingTrip.id, user.id)
    setIncomingTrip(null)
    clearIncomingOffer()
    router.replace('/(driver)')
  }

  return (
    <View style={styles.container}>
      <ConnectionBanner />

      <MapView
        style={styles.map}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        initialRegion={{
          latitude: incomingTrip.pickupLat,
          longitude: incomingTrip.pickupLng,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
      >
        <Marker
          coordinate={{ latitude: incomingTrip.pickupLat, longitude: incomingTrip.pickupLng }}
          title={t('pickup')}
          pinColor="#15803D"
        />
        <Marker
          coordinate={{ latitude: incomingTrip.dropLat, longitude: incomingTrip.dropLng }}
          title={t('dropoff')}
          pinColor="#DC2626"
        />
        <RoutePolyline polyline={polyline} />
      </MapView>

      <View style={styles.sheet}>
        <Text style={styles.title}>{t('newRideRequest')}</Text>

        <OfferCountdown
          expiresAt={incomingOffer?.expiresAt ?? null}
          offerSeconds={incomingOffer?.offerSeconds ?? null}
          onTimeUp={handleTimeUp}
        />

        <Text style={styles.meta}>
          {t('fareValue', { amount: String(incomingTrip.fare ?? '-') })}
          {' · '}
          {t(incomingTrip.serviceTier)}
        </Text>

        {incomingTrip.pickupAddress ? (
          <Text style={styles.meta}>{incomingTrip.pickupAddress}</Text>
        ) : (
          <Text style={styles.meta}>
            {t('pickup')} · {incomingTrip.pickupLat.toFixed(3)}, {incomingTrip.pickupLng.toFixed(3)}
          </Text>
        )}

        {incomingTrip.dropAddress ? (
          <Text style={styles.meta}>{incomingTrip.dropAddress}</Text>
        ) : (
          <Text style={styles.meta}>
            {t('dropoff')} · {incomingTrip.dropLat.toFixed(3)}, {incomingTrip.dropLng.toFixed(3)}
          </Text>
        )}

        <Text style={styles.meta}>
          {t('distance')}: {incomingTrip.distanceKm ?? '-'} km
          {incomingTrip.durationMin != null ? ` · ${t('duration')}: ${incomingTrip.durationMin.toFixed(0)} ${t('minute')}` : null}
        </Text>

        <View style={styles.actions}>
          <SlideToAccept onAccept={handleAccept} disabled={false} />
          <Pressable style={styles.declineButton} onPress={() => { handleReject() }}>
            <Text style={styles.declineText}>{t('decline')}</Text>
          </Pressable>
        </View>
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
  map: { flex: 1 },
  sheet: {
    padding: 16,
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    color: '#0F172A',
  },
  meta: {
    color: '#475569',
  },
  actions: {
    gap: 12,
    marginTop: 4,
  },
  declineButton: {
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#DC2626',
  },
  declineText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 16,
  },
})
