import { useEffect, useRef, useState } from 'react'
import { Text, View } from 'react-native'
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'

type OfferCountdownProps = {
  expiresAt: string | null
  offerSeconds?: number | null
  label: string
  onTimeUp?: () => void
}

export function OfferCountdown({
  expiresAt,
  offerSeconds,
  label,
  onTimeUp,
}: OfferCountdownProps): React.JSX.Element {
  const total = offerSeconds && offerSeconds > 0 ? offerSeconds : 60
  const [remaining, setRemaining] = useState(total)
  const progress = useSharedValue(1)

  // The previous version invoked onTimeUp on every tick once it hit zero.
  const firedRef = useRef(false)

  useEffect(() => {
    if (!expiresAt) {
      return
    }

    firedRef.current = false
    const deadline = new Date(expiresAt).getTime()

    const tick = (): void => {
      const secondsLeft = Math.max(0, Math.round((deadline - Date.now()) / 1000))
      setRemaining(secondsLeft)

      progress.value = withTiming(secondsLeft / total, { duration: 240 })

      if (secondsLeft === 0 && !firedRef.current) {
        firedRef.current = true
        onTimeUp?.()
      }
    }

    tick()
    const interval = setInterval(tick, 500)

    return () => { clearInterval(interval) }
  }, [expiresAt, onTimeUp, progress, total])

  const barStyle = useAnimatedStyle(() => ({
    width: `${Math.max(0, progress.value) * 100}%`,
  }))

  const isUrgent = remaining <= 10

  return (
    <View className="gap-2">
      <View className="flex-row items-baseline justify-between">
        <Text className="text-[13px] font-medium text-muted">{label}</Text>
        <Text
          className={[
            'text-xl font-black',
            isUrgent ? 'text-danger' : 'text-ink',
          ].join(' ')}
        >
          {remaining}s
        </Text>
      </View>

      <View className="h-1.5 overflow-hidden rounded-full bg-surface-sunken">
        <Animated.View
          style={barStyle}
          className={`h-full rounded-full ${isUrgent ? 'bg-danger' : 'bg-ink'}`}
        />
      </View>
    </View>
  )
}
