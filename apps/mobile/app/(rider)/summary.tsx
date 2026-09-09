import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { useCallback, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { Avatar, Button, ErrorText, Screen } from '../../components/ui'
import { useI18n } from '../../hooks/use-i18n'
import { useTrip } from '../../hooks/use-trip'
import { formatDistanceKm } from '../../lib/geo'
import { useTripStore } from '../../store/trip-store'

export default function TripSummaryScreen(): React.JSX.Element {
  const { t } = useI18n()
  const { activeTrip, initPayment } = useTrip()
  const driverInfo = useTripStore((state) => state.driverInfo)
  const clearTripState = useTripStore((state) => state.clearTripState)

  const [rating, setRating] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [paying, setPaying] = useState(false)

  const handlePay = useCallback(async (): Promise<void> => {
    if (!activeTrip) {
      return
    }

    setError(null)
    setPaying(true)

    try {
      await initPayment(activeTrip.id)
    } catch (payError) {
      setError(payError instanceof Error ? payError.message : t('payWithTelebirr'))
    } finally {
      setPaying(false)
    }
  }, [activeTrip, initPayment, t])

  const handleDone = useCallback((): void => {
    clearTripState()
    router.replace('/(rider)')
  }, [clearTripState])

  if (!activeTrip) {
    return (
      <Screen>
        <View className="items-center justify-center py-24">
          <Text className="text-base text-muted">{t('noActiveTrip')}</Text>
        </View>
      </Screen>
    )
  }

  const needsPayment = activeTrip.paymentStatus !== 'paid'
    && activeTrip.paymentMethod !== 'cash'

  return (
    <Screen footer={<Button label={t('back')} size="lg" onPress={handleDone} />}>
      <Animated.View entering={FadeInDown.duration(320)} className="gap-6 pt-4">
        <View className="items-center gap-3 py-4">
          <View className="h-16 w-16 items-center justify-center rounded-full bg-brand-100">
            <Ionicons name="checkmark" size={30} color="#15803D" />
          </View>
          <Text className="text-title font-black text-ink">{t('statusCompleted')}</Text>
          <Text className="text-3xl font-black text-ink">
            {activeTrip.fare === null
              ? '—'
              : t('fareValue', { amount: String(activeTrip.fare) })}
          </Text>
        </View>

        {driverInfo ? (
          <View className="items-center gap-3 rounded-card border border-line p-5">
            <Avatar name={driverInfo.driverName} size="lg" />
            <Text className="text-base font-bold text-ink">
              {driverInfo.driverName ?? t('driver')}
            </Text>
            <Text className="text-[13px] text-muted">{driverInfo.plate}</Text>

            <View className="mt-1 flex-row gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <Pressable
                  key={star}
                  accessibilityRole="button"
                  onPress={() => { setRating(star) }}
                  hitSlop={6}
                >
                  <Ionicons
                    name={star <= rating ? 'star' : 'star-outline'}
                    size={28}
                    color={star <= rating ? '#0D0D0D' : '#CFCFD4'}
                  />
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        <View className="gap-3 rounded-card bg-surface-muted p-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-[14px] text-muted">{t('distance')}</Text>
            <Text className="text-[14px] font-semibold text-ink">
              {activeTrip.distanceKm === null ? '—' : formatDistanceKm(activeTrip.distanceKm)}
            </Text>
          </View>
          <View className="flex-row items-center justify-between">
            <Text className="text-[14px] text-muted">{t('paymentMethod')}</Text>
            <Text className="text-[14px] font-semibold text-ink">
              {activeTrip.paymentMethod === 'cash' ? t('cash') : t('telebirr')}
            </Text>
          </View>
          <View className="flex-row items-center justify-between">
            <Text className="text-[14px] text-muted">{t('status')}</Text>
            <Text className="text-[14px] font-semibold text-ink">
              {activeTrip.paymentStatus === 'paid' ? t('paymentPaid') : t('paymentPending')}
            </Text>
          </View>
        </View>

        <ErrorText message={error} />

        {needsPayment ? (
          <Button
            label={t('payWithTelebirr')}
            size="lg"
            loading={paying}
            onPress={() => { void handlePay() }}
          />
        ) : null}
      </Animated.View>
    </Screen>
  )
}
