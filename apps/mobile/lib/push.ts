import { isRunningInExpoGo } from 'expo'
import * as Device from 'expo-device'
import { Platform } from 'react-native'
import { apiRequest } from './api'

type NotificationsModule = typeof import('expo-notifications')

let isNotificationHandlerConfigured = false

function configureNotificationHandler(Notifications: NotificationsModule): void {
  if (isNotificationHandlerConfigured) {
    return
  }

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  })

  isNotificationHandlerConfigured = true
}

export async function registerPushToken(): Promise<void> {
  try {
    // Remote push was removed from Expo Go in SDK 53. expo-notifications
    // registers a push token listener at module scope, which throws on Android
    // the moment it is imported, so bail out before the import is evaluated.
    if (isRunningInExpoGo()) {
      return
    }

    if (!Device.isDevice) {
      return
    }

    const Notifications = await import('expo-notifications')

    configureNotificationHandler(Notifications)

    const { status: existingStatus } = await Notifications.getPermissionsAsync()
    let finalStatus = existingStatus

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync()
      finalStatus = status
    }

    if (finalStatus !== 'granted') {
      return
    }

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
      })
    }

    const token = await Notifications.getDevicePushTokenAsync()

    await apiRequest('/users/fcm-token', {
      method: 'POST',
      body: JSON.stringify({ fcmToken: token.data }),
    })
  } catch (error) {
    console.error('[push:registerPushToken]', error)
  }
}
