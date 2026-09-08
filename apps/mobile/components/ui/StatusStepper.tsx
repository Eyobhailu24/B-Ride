import { Ionicons } from '@expo/vector-icons'
import { Text, View } from 'react-native'
import Animated, { FadeIn } from 'react-native-reanimated'
import type { TripStatus } from '../../types/trip'

type StatusStepperProps = {
  status: TripStatus
  labels: {
    requested: string
    accepted: string
    driverArrived: string
    inProgress: string
    completed: string
  }
}

const ORDER: TripStatus[] = [
  'requested',
  'accepted',
  'driver_arrived',
  'in_progress',
  'completed',
]

/**
 * Replaces the raw enum string the trip screens used to print. Cancelled is
 * a terminal state outside the happy path, so it renders as a single row.
 */
export function StatusStepper({ status, labels }: StatusStepperProps): React.JSX.Element {
  if (status === 'cancelled') {
    return (
      <View className="flex-row items-center gap-2">
        <Ionicons name="close-circle" size={18} color="#DC2626" />
        <Text className="text-base font-semibold text-danger">{labels.completed}</Text>
      </View>
    )
  }

  const activeIndex = ORDER.indexOf(status)
  const stepLabels = [
    labels.requested,
    labels.accepted,
    labels.driverArrived,
    labels.inProgress,
    labels.completed,
  ]

  return (
    <Animated.View entering={FadeIn.duration(220)} className="w-full gap-2">
      <View className="flex-row items-center gap-1.5">
        {ORDER.map((step, index) => (
          <View
            key={step}
            className={[
              'h-1 flex-1 rounded-full',
              index <= activeIndex ? 'bg-ink' : 'bg-surface-sunken',
            ].join(' ')}
          />
        ))}
      </View>

      <Text className="text-lg font-bold text-ink">
        {stepLabels[activeIndex] ?? stepLabels[0]}
      </Text>
    </Animated.View>
  )
}
