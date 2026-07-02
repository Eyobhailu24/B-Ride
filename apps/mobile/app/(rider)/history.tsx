import { useEffect, useState } from 'react'
import { FlatList, StyleSheet, Text, View } from 'react-native'
import { useI18n } from '../../hooks/use-i18n'
import { useTrip } from '../../hooks/use-trip'
import type { Trip } from '../../types/trip'

export default function RiderHistoryScreen(): React.JSX.Element {
  const { t } = useI18n()
  const { loadHistory } = useTrip()
  const [trips, setTrips] = useState<Trip[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    void loadHistory()
      .then(setTrips)
      .catch((loadError: unknown) => {
        setError(loadError instanceof Error ? loadError.message : t('noTripsYet'))
      })
  }, [loadHistory, t])

  return (
    <View style={styles.container}>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <FlatList
        data={trips}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={styles.empty}>{t('noTripsYet')}</Text>}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.title}>{item.status}</Text>
            <Text style={styles.meta}>
              {item.pickupAddress ?? `${item.pickupLat}, ${item.pickupLng}`}
            </Text>
            <Text style={styles.meta}>
              {t('fareValue', { amount: String(item.fare ?? '-') })} · {new Date(item.createdAt).toLocaleString()}
            </Text>
          </View>
        )}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  list: {
    padding: 16,
    gap: 12,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  meta: {
    color: '#475569',
    marginTop: 4,
  },
  empty: {
    textAlign: 'center',
    color: '#64748B',
    marginTop: 40,
  },
  error: {
    color: '#DC2626',
    padding: 16,
  },
})
