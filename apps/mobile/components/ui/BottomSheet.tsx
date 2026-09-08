import { useCallback, useEffect } from 'react'
import { ScrollView, useWindowDimensions, View } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

type BottomSheetProps = {
  children: React.ReactNode
  /** Snap heights as a fraction of screen height, ascending. */
  snapPoints?: number[]
  initialSnap?: number
  onSnapChange?: (index: number) => void
  scrollable?: boolean
}

const SPRING = { damping: 20, stiffness: 190, mass: 0.5 }

/**
 * Drag-to-expand sheet. Translation runs entirely on the UI thread so the
 * gesture stays smooth while JS is busy handling sockets and map updates.
 */
export function BottomSheet({
  children,
  snapPoints = [0.32, 0.72],
  initialSnap = 0,
  onSnapChange,
  scrollable = true,
}: BottomSheetProps): React.JSX.Element {
  const { height } = useWindowDimensions()
  const insets = useSafeAreaInsets()

  const heights = snapPoints.map((point) => point * height)
  const maxHeight = heights[heights.length - 1] ?? height * 0.72
  const initialHeight = heights[initialSnap] ?? heights[0] ?? height * 0.32

  const sheetHeight = useSharedValue(initialHeight)
  const startHeight = useSharedValue(initialHeight)

  useEffect(() => {
    sheetHeight.value = withSpring(initialHeight, SPRING)
  }, [initialHeight, sheetHeight])

  const notifySnap = useCallback(
    (nextHeight: number) => {
      if (!onSnapChange) {
        return
      }

      let closest = 0
      heights.forEach((candidate, index) => {
        if (Math.abs(candidate - nextHeight) < Math.abs((heights[closest] ?? 0) - nextHeight)) {
          closest = index
        }
      })
      onSnapChange(closest)
    },
    [heights, onSnapChange],
  )

  const panGesture = Gesture.Pan()
    .onStart(() => {
      startHeight.value = sheetHeight.value
    })
    .onUpdate((event) => {
      // Dragging up (negative translationY) grows the sheet.
      const next = startHeight.value - event.translationY
      const min = heights[0] ?? 0
      sheetHeight.value = Math.min(Math.max(next, min * 0.6), maxHeight)
    })
    .onEnd((event) => {
      const projected = sheetHeight.value - event.velocityY * 0.12

      let target = heights[0] ?? 0
      heights.forEach((candidate) => {
        if (Math.abs(candidate - projected) < Math.abs(target - projected)) {
          target = candidate
        }
      })

      sheetHeight.value = withSpring(target, SPRING)
      runOnJS(notifySnap)(target)
    })

  const animatedStyle = useAnimatedStyle(() => ({
    height: sheetHeight.value,
  }))

  return (
    <Animated.View
      style={animatedStyle}
      className="absolute bottom-0 left-0 right-0 rounded-t-sheet bg-surface shadow-lg"
    >
      <GestureDetector gesture={panGesture}>
        <View className="items-center pb-1 pt-3">
          <View className="h-1 w-10 rounded-full bg-line-strong" />
        </View>
      </GestureDetector>

      {scrollable ? (
        <ScrollView
          className="flex-1 px-5"
          contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        <View className="flex-1 px-5" style={{ paddingBottom: insets.bottom + 12 }}>
          {children}
        </View>
      )}
    </Animated.View>
  )
}
