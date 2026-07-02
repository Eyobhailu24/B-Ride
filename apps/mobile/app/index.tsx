import { Redirect } from 'expo-router'
import { ActivityIndicator, StyleSheet, View } from 'react-native'
import { useAuthStore } from '../store/auth-store'

export default function IndexScreen(): React.JSX.Element {
  const user = useAuthStore((state) => state.user)
  const isHydrated = useAuthStore((state) => state.isHydrated)

  if (!isHydrated) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#15803D" />
      </View>
    )
  }

  if (!user) {
    return <Redirect href="/(auth)/phone" />
  }

  if (user.role === 'driver') {
    return <Redirect href="/(driver)" />
  }

  return <Redirect href="/(rider)" />
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
  },
})
