import { Stack } from 'expo-router'

export default function SharedLayout(): React.JSX.Element {
  return (
    <Stack screenOptions={{ headerShown: true }}>
      <Stack.Screen name="profile" options={{ title: 'Profile' }} />
    </Stack>
  )
}

