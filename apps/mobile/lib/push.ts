import * as Device from 'expo-device'
import Constants from 'expo-constants'
import * as Notifications from 'expo-notifications'
import { Platform } from 'react-native'
import { apiRequest } from './api'

let isNotificationHandlerConfigured = false

function isExpoGo(): boolean {
  return Constants.executionEnvironment === 'storeClient' || Constants.appOwnership === 'expo'
}

function configureNotificationHandler(): void {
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
    // Expo Go on Android does not support remote push APIs.
    if (isExpoGo()) {
      return
    }

    if (!Device.isDevice) {
      return
    }

    configureNotificationHandler()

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
    if (error instanceof Error && error.message.includes('removed from Expo Go')) {
      return
    }
    console.error('[push:registerPushToken]', error)
  }
}
