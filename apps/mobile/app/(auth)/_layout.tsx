import { Stack } from 'expo-router'

// Headers are drawn inside each screen so titles go through i18n; the native
// header used to carry hardcoded English strings.
export default function AuthLayout(): React.JSX.Element {
  return <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }} />
}
