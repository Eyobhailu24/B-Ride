import { useI18n } from './use-i18n'
import type { TripStatus } from '../types/trip'

type StepperLabels = {
  requested: string
  accepted: string
  driverArrived: string
  inProgress: string
  completed: string
}

/**
 * Trip status used to be rendered as the raw enum value ("driver_arrived").
 * These map the wire values onto translated copy.
 */
export function useTripLabels(): {
  stepperLabels: StepperLabels
  labelForStatus: (status: TripStatus) => string
} {
  const { t } = useI18n()

  const stepperLabels: StepperLabels = {
    requested: t('statusRequested'),
    accepted: t('statusAccepted'),
    driverArrived: t('statusDriverArrived'),
    inProgress: t('statusInProgress'),
    completed: t('statusCompleted'),
  }

  const labelForStatus = (status: TripStatus): string => {
    switch (status) {
      case 'requested':
        return stepperLabels.requested
      case 'accepted':
        return stepperLabels.accepted
      case 'driver_arrived':
        return stepperLabels.driverArrived
      case 'in_progress':
        return stepperLabels.inProgress
      case 'completed':
        return stepperLabels.completed
      case 'cancelled':
        return t('statusCancelled')
    }
  }

  return { stepperLabels, labelForStatus }
}
