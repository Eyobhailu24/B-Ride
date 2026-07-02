import { useEffect, useMemo, useRef, useState } from 'react'
import { Animated, PanResponder, StyleSheet, Text, View } from 'react-native'
import { useI18n } from '../../hooks/use-i18n'

type SlideToAcceptProps = {
  disabled?: boolean
  onAccept: () => void
}

export function SlideToAccept({
  disabled = false,
  onAccept,
}: SlideToAcceptProps): React.JSX.Element {
  const { t } = useI18n()
  const trackWidthRef = useRef<number>(0)

  const [trackWidth, setTrackWidth] = useState(0)
  const thumbX = useRef(new Animated.Value(0)).current
  const [accepted, setAccepted] = useState(false)

  const maxThumbX = useMemo(() => {
    if (!trackWidth) return 0
    // Thumb width is ~44; clamp thumb center inside track.
    return Math.max(0, trackWidth - 44)
  }, [trackWidth])

  useEffect(() => {
    // Reset when disabled toggles off (new offer).
    if (!disabled) {
      setAccepted(false)
      thumbX.setValue(0)
    }
  }, [disabled, thumbX])

  const panResponder = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: () => !disabled && !accepted,
    onPanResponderMove: (_evt, gestureState) => {
      if (disabled || accepted) return
      const x = Math.max(0, Math.min(maxThumbX, gestureState.dx))
      thumbX.setValue(x)
    },
    onPanResponderRelease: (_evt, gestureState) => {
      if (disabled || accepted) return
      const x = Math.max(0, Math.min(maxThumbX, gestureState.dx))

      // Slide threshold (80%).
      if (x >= maxThumbX * 0.8) {
        setAccepted(true)
        thumbX.setValue(maxThumbX)
        onAccept()
      } else {
        Animated.spring(thumbX, {
          toValue: 0,
          useNativeDriver: false,
        }).start()
      }
    },
  }), [accepted, disabled, maxThumbX, onAccept, thumbX])

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{t('slideToAccept')}</Text>
      <View
        style={[styles.track, disabled ? styles.trackDisabled : null]}
        onLayout={(e) => {
          trackWidthRef.current = e.nativeEvent.layout.width
          setTrackWidth(e.nativeEvent.layout.width)
        }}
        {...panResponder.panHandlers}
      >
        <Animated.View style={[styles.thumb, { transform: [{ translateX: thumbX }] }]}>
          <Text style={styles.thumbText}>{'›'}</Text>
        </Animated.View>
        <View style={styles.trackTextOverlay}>
          <Text style={styles.trackText}>{t('slideToAcceptHint')}</Text>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 8,
  },
  label: {
    color: '#475569',
    fontSize: 12,
    fontWeight: '600',
  },
  track: {
    height: 52,
    borderRadius: 14,
    backgroundColor: '#DCFCE7',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  trackDisabled: {
    opacity: 0.5,
  },
  thumb: {
    position: 'absolute',
    left: 0,
    top: 4,
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#15803D',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  thumbText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '900',
  },
  trackTextOverlay: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  trackText: {
    color: '#065F46',
    fontSize: 16,
    fontWeight: '800',
  },
})

