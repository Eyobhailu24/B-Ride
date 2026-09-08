export const OTP_TTL_SECONDS = 300
export const SESSION_TTL_SECONDS = 86400
export const DRIVER_LOC_TTL_SECONDS = 30

export const OTP_REQUEST_LIMIT = 5
export const OTP_REQUEST_WINDOW_SECONDS = 3600

export const OTP_KEY_PREFIX = 'otp:'
export const OTP_RATE_KEY_PREFIX = 'otp:rate:'
export const SESSION_KEY_PREFIX = 'session:'
export const DRIVER_LOC_KEY_PREFIX = 'driver:loc:'
export const DRIVER_ONLINE_KEY = 'driver:online'
export const TRIP_ACTIVE_KEY_PREFIX = 'trip:active:'
export const TRIP_REJECTED_KEY_PREFIX = 'trip:rejected:'
export const TRIP_REJECTED_TTL_SECONDS = 600
export const TRIP_OFFER_KEY_PREFIX = 'trip:offer:'
export const DRIVER_OFFER_TIMEOUT_SECONDS = 60
export const DRIVER_VISIBILITY_RADIUS_KM = 5
export const DRIVER_MATCH_RADIUS_KM = 10
export const FARE_CONFIG_KEY = 'fare:config'
export const FARE_CONFIG_TTL_SECONDS = 3600
export const TRIP_NO_DRIVERS_NOTIFIED_PREFIX = 'trip:no_drivers_notified:'

export const USER_ROOM_PREFIX = 'user:'
export const TRIP_ROOM_PREFIX = 'trip:'

export const PHONE_REGEX = /^\+251[0-9]{9}$/

export const CANCELLABLE_TRIP_STATUSES = [
  'requested',
  'accepted',
  'driver_arrived',
] as const
