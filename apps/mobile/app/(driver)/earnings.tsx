import { useEffect, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { ConnectionBanner } from '../../components/ConnectionBanner'
import { PrimaryButton } from '../../components/PrimaryButton'
import { useI18n } from '../../hooks/use-i18n'
import { apiRequest } from '../../lib/api'

type EarningsResponse = {
  totalEtb: number
  tripCount: number
}

function startOfDaysAgo(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() - days)
  date.setHours(0, 0, 0, 0)
  return date.toISOString()
}

function endOfToday(): string {
  const date = new Date()
  date.setHours(23, 59, 59, 999)
  return date.toISOString()
}

export default function DriverEarningsScreen(): React.JSX.Element {
  const { t } = useI18n()
  const [totalEtb, setTotalEtb] = useState(0)
  const [tripCount, setTripCount] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const loadEarnings = async (): Promise<void> => {
    try {
      setLoading(true)
      setError(null)

      const from = startOfDaysAgo(7)
      const to = endOfToday()
      const response = await apiRequest<EarningsResponse>(
        `/drivers/earnings?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
      )

      setTotalEtb(response.totalEtb)
      setTripCount(response.tripCount)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('failedToLoadEarnings'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadEarnings()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <View style={styles.container}>
      <ConnectionBanner />

      <View style={styles.panel}>
        <Text style={styles.heading}>{t('earnings')}</Text>
        <Text style={styles.subtitle}>{t('lastSevenDays')}</Text>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={styles.card}>
          <Text style={styles.label}>{t('totalEarnings')}</Text>
          <Text style={styles.amount}>{t('fareValue', { amount: String(totalEtb) })}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>{t('completedTrips')}</Text>
          <Text style={styles.count}>{tripCount}</Text>
        </View>

        <PrimaryButton
          label={loading ? t('requesting') : t('refresh')}
          onPress={() => { void loadEarnings() }}
          disabled={loading}
        />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    padding: 16,
  },
  panel: {
    gap: 12,
  },
  heading: {
    fontSize: 22,
    fontWeight: '900',
    color: '#0F172A',
  },
  subtitle: {
    color: '#475569',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
  },
  label: {
    color: '#475569',
    fontWeight: '600',
  },
  amount: {
    fontSize: 28,
    fontWeight: '900',
    color: '#15803D',
  },
  count: {
    fontSize: 28,
    fontWeight: '900',
    color: '#0F172A',
  },
  error: {
    color: '#DC2626',
  },
})
