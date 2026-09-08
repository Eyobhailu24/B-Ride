import { Ionicons } from '@expo/vector-icons'
import { useEffect } from 'react'
import { Text, View } from 'react-native'
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated'

type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info'

const toneStyles: Record<BadgeTone, { container: string; label: string }> = {
  neutral: { container: 'bg-surface-sunken', label: 'text-muted-strong' },
  success: { container: 'bg-brand-100', label: 'text-brand-700' },
  warning: { container: 'bg-amber-100', label: 'text-warning' },
  danger: { container: 'bg-red-100', label: 'text-danger' },
  info: { container: 'bg-blue-100', label: 'text-info' },
}

export function Badge({
  label,
  tone = 'neutral',
}: {
  label: string
  tone?: BadgeTone
}): React.JSX.Element {
  const style = toneStyles[tone]

  return (
    <View className={`self-start rounded-full px-2.5 py-1 ${style.container}`}>
      <Text className={`text-[12px] font-semibold ${style.label}`}>{label}</Text>
    </View>
  )
}

/** Low-cost opacity pulse — one timing loop per block, no layout thrash. */
export function Skeleton({ className = 'h-4 w-full' }: { className?: string }): React.JSX.Element {
  const opacity = useSharedValue(0.5)

  useEffect(() => {
    opacity.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 700 }),
        withTiming(0.5, { duration: 700 }),
      ),
      -1,
      false,
    )
  }, [opacity])

  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }))

  return (
    <Animated.View
      style={animatedStyle}
      className={`rounded-tile bg-surface-sunken ${className}`}
    />
  )
}

export function EmptyState({
  icon,
  title,
  description,
}: {
  icon: keyof typeof Ionicons.glyphMap
  title: string
  description?: string
}): React.JSX.Element {
  return (
    <View className="items-center justify-center gap-2 px-8 py-16">
      <View className="mb-1 h-14 w-14 items-center justify-center rounded-full bg-surface-sunken">
        <Ionicons name={icon} size={24} color="#9A9AA2" />
      </View>
      <Text className="text-center text-base font-semibold text-ink">{title}</Text>
      {description ? (
        <Text className="text-center text-[14px] leading-5 text-muted">{description}</Text>
      ) : null}
    </View>
  )
}

export function ErrorText({ message }: { message: string | null }): React.JSX.Element | null {
  if (!message) {
    return null
  }

  return (
    <View className="flex-row items-center gap-2 rounded-tile bg-red-50 px-3 py-2.5">
      <Ionicons name="alert-circle" size={16} color="#DC2626" />
      <Text className="flex-1 text-[13px] text-danger">{message}</Text>
    </View>
  )
}
