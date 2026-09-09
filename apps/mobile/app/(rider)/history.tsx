import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { Text, View } from 'react-native'
import { EmptyState, ErrorText, Screen, Skeleton } from '../../components/ui'
import { useI18n } from '../../hooks/use-i18n'
import { useTrip } from '../../hooks/use-trip'
import { useTripLabels } from '../../hooks/use-trip-labels'
import { formatDistanceKm } from '../../lib/geo'
import type { Trip } from '../../types/trip'

function TripRow({ trip, statusLabel }: { trip: Trip; statusLabel: string }): React.JSX.Element {
  const { t } = useI18n()
  const isCancelled = trip.status === 'cancelled'

  return (
    <View className="flex-row items-center gap-3 border-b border-line py-4">
      <View
        className={[
          'h-10 w-10 items-center justify-center rounded-full',
          isCancelled ? 'bg-red-50' : 'bg-surface-sunken',
        ].join(' ')}
      >
        <Ionicons
          name={isCancelled ? 'close' : 'checkmark'}
          size={18}
          color={isCancelled ? '#DC2626' : '#0D0D0D'}
        />
      </View>

      <View className="flex-1 gap-0.5">
        <Text numberOfLines={1} className="text-[15px] font-semibold text-ink">
          {trip.dropAddress ?? `${trip.dropLat.toFixed(4)}, ${trip.dropLng.toFixed(4)}`}
        </Text>
        <Text className="text-[13px] text-muted">
          {new Date(trip.createdAt).toLocaleDateString()} · {statusLabel}
        </Text>
      </View>

      <View className="items-end gap-0.5">
        <Text className="text-[15px] font-black text-ink">
          {trip.fare === null ? '—' : t('fareValue', { amount: String(trip.fare) })}
        </Text>
        {trip.distanceKm === null ? null : (
          <Text className="text-[12px] text-muted">{formatDistanceKm(trip.distanceKm)}</Text>
        )}
      </View>
    </View>
  )
}

export default function RiderHistoryScreen(): React.JSX.Element {
  const { t } = useI18n()
  const { loadHistory } = useTrip()
  const { labelForStatus } = useTripLabels()

  const [trips, setTrips] = useState<Trip[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async (isRefresh: boolean): Promise<void> => {
    setError(null)

    if (isRefresh) {
      setRefreshing(true)
    }

    try {
      setTrips(await loadHistory())
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : t('tripHistory'))
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [loadHistory, t])

  useFocusEffect(
    useCallback(() => {
      void load(false)
    }, [load]),
  )

  return (
    <Screen refreshing={refreshing} onRefresh={() => { void load(true) }}>
      <Text className="pb-4 pt-2 text-title font-black text-ink">{t('activity')}</Text>

      <ErrorText message={error} />

      {loading ? (
        <View className="gap-4 pt-2">
          {[0, 1, 2, 3].map((key) => (
            <View key={key} className="flex-row items-center gap-3">
              <Skeleton className="h-10 w-10 rounded-full" />
              <View className="flex-1 gap-2">
                <Skeleton className="h-4 w-3/5" />
                <Skeleton className="h-3 w-2/5" />
              </View>
              <Skeleton className="h-4 w-16" />
            </View>
          ))}
        </View>
      ) : null}

      {!loading && trips.length === 0 ? (
        <EmptyState
          icon="receipt-outline"
          title={t('noTripsYet')}
          description={t('tagline')}
        />
      ) : null}

      {trips.map((trip) => (
        <TripRow key={trip.id} trip={trip} statusLabel={labelForStatus(trip.status)} />
      ))}
    </Screen>
  )
}
