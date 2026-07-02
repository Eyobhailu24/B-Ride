import { Stack } from 'expo-router'

export default function AuthLayout(): React.JSX.Element {
  return (
    <Stack screenOptions={{ headerShown: true, title: 'Bishoftu Ride' }}>
      <Stack.Screen name="phone" options={{ title: 'Enter phone' }} />
      <Stack.Screen name="otp" options={{ title: 'Verify OTP' }} />
    </Stack>
  )
}
