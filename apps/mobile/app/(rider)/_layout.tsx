import { Stack } from 'expo-router'

export default function RiderLayout(): React.JSX.Element {
  return (
    <Stack screenOptions={{ headerShown: true }}>
      <Stack.Screen name="index" options={{ title: 'Book a ride' }} />
      <Stack.Screen name="options" options={{ title: 'Ride options' }} />
      <Stack.Screen name="trip" options={{ title: 'Active trip' }} />
      <Stack.Screen name="summary" options={{ title: 'Trip summary' }} />
      <Stack.Screen name="history" options={{ title: 'Trip history' }} />
    </Stack>
  )
}
