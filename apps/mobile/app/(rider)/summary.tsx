import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { ConnectionBanner } from '../../components/ConnectionBanner'
import { PrimaryButton } from '../../components/PrimaryButton'
import { useI18n } from '../../hooks/use-i18n'
import { useTrip } from '../../hooks/use-trip'
import { useTripStore } from '../../store/trip-store'

export default function RiderSummaryScreen(): React.JSX.Element {
  const { t } = useI18n()
  const { activeTrip, initPayment, cancelTrip } = useTrip()
  const driverInfo = useTripStore((state) => state.driverInfo)

  const [error, setError] = useState<string | null>(null)
  const [paying, setPaying] = useState(false)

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

  const canPayOnline = activeTrip.status === 'completed'
    && activeTrip.paymentMethod !== 'cash'
    && activeTrip.paymentStatus === 'pending'

  return (
    <View style={styles.container}>
      <ConnectionBanner />

      <View style={styles.panel}>
        <Text style={styles.heading}>{t('tripSummary')}</Text>

        <Text style={styles.meta}>
          {t('status')}: {activeTrip.status}
        </Text>

        <Text style={styles.meta}>
          {t('fareValue', { amount: String(activeTrip.fare ?? '-') })}
        </Text>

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
            disabled={paying}
            onPress={() => {
              setPaying(true)
              setError(null)
              void initPayment(activeTrip.id)
                .catch((paymentError: unknown) => {
                  setError(paymentError instanceof Error ? paymentError.message : t('requesting'))
                })
                .finally(() => { setPaying(false) })
            }}
          />
        ) : null}

        <PrimaryButton
          label={t('tripHistory')}
          onPress={() => { router.push('/(rider)/history') }}
        />

        <PrimaryButton
          label={t('cancelTrip')}
          onPress={() => {
            void cancelTrip(activeTrip.id, t('cancelTrip'), 'rider').finally(() => {
              router.replace('/(rider)')
            })
          }}
        />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  panel: { padding: 16, gap: 8, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E2E8F0' },
  heading: { fontSize: 18, fontWeight: '900', color: '#0F172A' },
  meta: { color: '#475569' },
  error: { color: '#DC2626' },
})

