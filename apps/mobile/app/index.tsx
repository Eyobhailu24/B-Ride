import { Redirect } from 'expo-router'
import { useEffect } from 'react'
import { Text, View } from 'react-native'
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated'
import { useAuthStore } from '../store/auth-store'

function Splash(): React.JSX.Element {
  const pulse = useSharedValue(1)

  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.08, { duration: 620 }),
        withTiming(1, { duration: 620 }),
      ),
      -1,
      false,
    )
  }, [pulse])

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }))

  return (
    <View className="flex-1 items-center justify-center bg-ink">
      <Animated.View
        className="h-20 w-20 items-center justify-center rounded-card bg-brand-600"
        style={animatedStyle}
      >
        <Text className="text-3xl font-black text-white">B</Text>
      </Animated.View>
      <Text className="mt-5 text-base font-semibold tracking-wide text-white">
        Bishoftu Ride
      </Text>
    </View>
  )
}

export default function IndexScreen(): React.JSX.Element {
  const user = useAuthStore((state) => state.user)
  const isHydrated = useAuthStore((state) => state.isHydrated)

  if (!isHydrated) {
    return <Splash />
  }

  if (!user) {
    return <Redirect href="/(auth)/welcome" />
  }

  if (user.role === 'driver') {
    return <Redirect href="/(driver)" />
  }

  return <Redirect href="/(rider)" />
}
