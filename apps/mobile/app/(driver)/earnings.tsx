import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { Text, View } from 'react-native'
import Animated, { FadeIn } from 'react-native-reanimated'
import {
  Card,
  ErrorText,
  Screen,
  SegmentedControl,
  Skeleton,
} from '../../components/ui'
import { useI18n } from '../../hooks/use-i18n'
import { apiRequest } from '../../lib/api'

type Period = 'today' | 'week' | 'month'

type EarningsResponse = {
  totalEtb: number
  tripCount: number
}

/** Inclusive start of the selected period, in local time. */
function rangeFor(period: Period): { from: string; to: string } {
  const now = new Date()
  const from = new Date(now)

  from.setHours(0, 0, 0, 0)

  if (period === 'week') {
    from.setDate(from.getDate() - 6)
  }

  if (period === 'month') {
    from.setDate(from.getDate() - 29)
  }

  return { from: from.toISOString(), to: now.toISOString() }
}

export default function DriverEarningsScreen(): React.JSX.Element {
  const { t } = useI18n()
  const [period, setPeriod] = useState<Period>('today')
  const [earnings, setEarnings] = useState<EarningsResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async (isRefresh: boolean): Promise<void> => {
    setError(null)

    if (isRefresh) {
      setRefreshing(true)
    }

    try {
      const { from, to } = rangeFor(period)
      const query = `?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`
      setEarnings(await apiRequest<EarningsResponse>(`/drivers/earnings${query}`))
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : t('failedToLoadEarnings'))
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [period, t])

  useFocusEffect(
    useCallback(() => {
      setLoading(true)
      void load(false)
    }, [load]),
  )

  return (
    <Screen refreshing={refreshing} onRefresh={() => { void load(true) }}>
      <Text className="pb-4 pt-2 text-title font-black text-ink">{t('earnings')}</Text>

      <View className="gap-5">
        <SegmentedControl
          value={period}
          onChange={setPeriod}
          segments={[
            { value: 'today', label: t('today') },
            { value: 'week', label: t('thisWeek') },
            { value: 'month', label: t('thisMonth') },
          ]}
        />

        <ErrorText message={error} />

        {loading ? (
          <View className="gap-3">
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-20 w-full" />
          </View>
        ) : null}

        {!loading && earnings ? (
          <Animated.View entering={FadeIn.duration(240)} className="gap-3">
            <View className="items-center gap-2 rounded-card bg-ink px-5 py-7">
              <Text className="text-[13px] font-medium text-white/60">
                {t('totalEarnings')}
              </Text>
              <Text className="text-4xl font-black text-white">
                {t('fareValue', { amount: earnings.totalEtb.toFixed(2) })}
              </Text>
            </View>

            <Card>
              <View className="flex-row items-center gap-3">
                <View className="h-11 w-11 items-center justify-center rounded-full bg-surface-sunken">
                  <Ionicons name="checkmark-done" size={20} color="#0D0D0D" />
                </View>
                <View className="flex-1">
                  <Text className="text-[13px] text-muted">{t('completedTrips')}</Text>
                  <Text className="text-xl font-black text-ink">{earnings.tripCount}</Text>
                </View>
              </View>
            </Card>

            {earnings.tripCount > 0 ? (
              <Card>
                <View className="flex-row items-center justify-between">
                  <Text className="text-[14px] text-muted">{t('fare')}</Text>
                  <Text className="text-[15px] font-bold text-ink">
                    {t('fareValue', {
                      amount: (earnings.totalEtb / earnings.tripCount).toFixed(2),
                    })}
                  </Text>
                </View>
              </Card>
            ) : null}
          </Animated.View>
        ) : null}
      </View>
    </Screen>
  )
}
