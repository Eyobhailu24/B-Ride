import { Ionicons } from '@expo/vector-icons'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive'
type ButtonSize = 'sm' | 'md' | 'lg'

type ButtonProps = {
  label: string
  onPress: () => void
  variant?: ButtonVariant
  size?: ButtonSize
  disabled?: boolean
  loading?: boolean
  icon?: keyof typeof Ionicons.glyphMap
  fullWidth?: boolean
}

const containerByVariant: Record<ButtonVariant, string> = {
  primary: 'bg-ink',
  secondary: 'bg-surface-sunken',
  outline: 'bg-surface border border-line-strong',
  ghost: 'bg-transparent',
  destructive: 'bg-danger',
}

const labelByVariant: Record<ButtonVariant, string> = {
  primary: 'text-white',
  secondary: 'text-ink',
  outline: 'text-ink',
  ghost: 'text-ink',
  destructive: 'text-white',
}

const containerBySize: Record<ButtonSize, string> = {
  sm: 'px-4 py-2 rounded-tile',
  md: 'px-5 py-3.5 rounded-tile',
  lg: 'px-6 py-4 rounded-card',
}

const labelBySize: Record<ButtonSize, string> = {
  sm: 'text-sm',
  md: 'text-base',
  lg: 'text-[17px]',
}

const spinnerByVariant: Record<ButtonVariant, string> = {
  primary: '#FFFFFF',
  secondary: '#0D0D0D',
  outline: '#0D0D0D',
  ghost: '#0D0D0D',
  destructive: '#FFFFFF',
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  icon,
  fullWidth = true,
}: ButtonProps): React.JSX.Element {
  const scale = useSharedValue(1)
  const isBlocked = disabled || loading

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }))

  return (
    <Animated.View style={animatedStyle} className={fullWidth ? 'w-full' : 'self-start'}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: isBlocked, busy: loading }}
        disabled={isBlocked}
        onPress={onPress}
        onPressIn={() => { scale.value = withTiming(0.97, { duration: 90 }) }}
        onPressOut={() => { scale.value = withTiming(1, { duration: 120 }) }}
        className={[
          'flex-row items-center justify-center',
          containerByVariant[variant],
          containerBySize[size],
          isBlocked ? 'opacity-40' : '',
        ].join(' ')}
      >
        {loading ? (
          <ActivityIndicator size="small" color={spinnerByVariant[variant]} />
        ) : (
          <View className="flex-row items-center justify-center gap-2">
            {icon ? (
              <Ionicons
                name={icon}
                size={size === 'sm' ? 16 : 19}
                color={spinnerByVariant[variant]}
              />
            ) : null}
            <Text
              numberOfLines={1}
              className={[
                'font-semibold',
                labelByVariant[variant],
                labelBySize[size],
              ].join(' ')}
            >
              {label}
            </Text>
          </View>
        )}
      </Pressable>
    </Animated.View>
  )
}
