import { Stack } from 'expo-router'

export default function DriverLayout(): React.JSX.Element {
  return (
    <Stack screenOptions={{ headerShown: true }}>
      <Stack.Screen name="index" options={{ title: 'Driver dashboard' }} />
      <Stack.Screen name="incoming" options={{ title: 'Incoming request' }} />
      <Stack.Screen name="active" options={{ title: 'Active trip' }} />
      <Stack.Screen name="earnings" options={{ title: 'Earnings' }} />
    </Stack>
  )
}
