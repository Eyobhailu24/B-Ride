import { Ionicons } from '@expo/vector-icons'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, {
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated'

type SlideToAcceptProps = {
  label: string
  onAccept: () => void
  disabled?: boolean
}

const THUMB_SIZE = 52
const TRACK_PADDING = 4

/**
 * Drag-to-confirm, replacing the PanResponder version that animated on the JS
 * thread. Everything here runs on the UI thread, so the thumb keeps tracking
 * the finger even while socket traffic is busy.
 */
export function SlideToAccept({
  label,
  onAccept,
  disabled = false,
}: SlideToAcceptProps): React.JSX.Element {
  const [trackWidth, setTrackWidth] = useState(0)
  const offset = useSharedValue(0)

  const maxOffset = Math.max(0, trackWidth - THUMB_SIZE - TRACK_PADDING * 2)

  const panGesture = Gesture.Pan()
    .enabled(!disabled && maxOffset > 0)
    .onUpdate((event) => {
      offset.value = Math.min(Math.max(event.translationX, 0), maxOffset)
    })
    .onEnd(() => {
      if (offset.value > maxOffset * 0.75) {
        offset.value = withSpring(maxOffset, { damping: 18, stiffness: 200 })
        runOnJS(onAccept)()
        return
      }

      offset.value = withSpring(0, { damping: 18, stiffness: 200 })
    })

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: offset.value }],
  }))

  const fillStyle = useAnimatedStyle(() => ({
    width: offset.value + THUMB_SIZE,
  }))

  const labelStyle = useAnimatedStyle(() => ({
    opacity: maxOffset === 0
      ? 1
      : interpolate(offset.value, [0, maxOffset * 0.6], [1, 0], 'clamp'),
  }))

  return (
    <View
      onLayout={(event) => { setTrackWidth(event.nativeEvent.layout.width) }}
      className={[
        'h-[60px] justify-center overflow-hidden rounded-full bg-surface-sunken',
        disabled ? 'opacity-40' : '',
      ].join(' ')}
      style={{ padding: TRACK_PADDING }}
    >
      <Animated.View
        style={fillStyle}
        className="absolute left-0 h-full rounded-full bg-brand-100"
      />

      <Animated.View style={labelStyle} className="absolute w-full items-center">
        <Text className="text-[15px] font-bold text-ink">{label}</Text>
      </Animated.View>

      <GestureDetector gesture={panGesture}>
        <Animated.View
          style={[thumbStyle, { width: THUMB_SIZE, height: THUMB_SIZE }]}
          className="items-center justify-center rounded-full bg-brand-600 shadow-md"
        >
          <Ionicons name="chevron-forward" size={22} color="#FFFFFF" />
        </Animated.View>
      </GestureDetector>
    </View>
  )
}
