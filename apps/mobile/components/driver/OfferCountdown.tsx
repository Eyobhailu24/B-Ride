import { useEffect, useMemo, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useI18n } from '../../hooks/use-i18n'

type OfferCountdownProps = {
  expiresAt: string | null
  offerSeconds?: number | null
  onTimeUp?: () => void
}

function formatSeconds(totalSeconds: number): string {
  const secs = Math.max(0, Math.floor(totalSeconds))
  return `${secs}s`
}

export function OfferCountdown({
  expiresAt,
  offerSeconds,
  onTimeUp,
}: OfferCountdownProps): React.JSX.Element | null {
  const { t } = useI18n()
  const initial = useMemo(() => {
    if (!expiresAt) return offerSeconds ?? null
    const ms = new Date(expiresAt).getTime() - Date.now()
    return Number.isFinite(ms) ? Math.max(0, Math.ceil(ms / 1000)) : null
  }, [expiresAt, offerSeconds])

  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(initial)
  useEffect(() => {
    if (!expiresAt) {
      return
    }

    let cancelled = false
    const tick = (): void => {
      if (cancelled) return

      const ms = new Date(expiresAt).getTime() - Date.now()
      const secs = Math.max(0, Math.ceil(ms / 1000))
      setRemainingSeconds(secs)

      if (secs <= 0) {
        onTimeUp?.()
      }
    }

    tick()
    const interval = setInterval(tick, 500)

    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [expiresAt, onTimeUp])

  if (remainingSeconds === null) {
    return null
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{t('offerExpiresIn')}</Text>
      <Text style={styles.time}>{formatSeconds(remainingSeconds)}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    gap: 2,
  },
  label: {
    color: '#475569',
    fontSize: 12,
    fontWeight: '600',
  },
  time: {
    color: '#DC2626',
    fontSize: 22,
    fontWeight: '900',
  },
})

