import { StyleSheet, Text, View } from 'react-native'
import { useI18n } from '../hooks/use-i18n'
import { useTripStore } from '../store/trip-store'

export function ConnectionBanner(): React.JSX.Element | null {
  const { t } = useI18n()
  const isConnected = useTripStore((state) => state.isSocketConnected)

  if (isConnected) {
    return null
  }

  return (
    <View style={styles.banner}>
      <Text style={styles.text}>{t('connectionLost')}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: '#B45309',
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  text: {
    color: '#FFFFFF',
    textAlign: 'center',
    fontWeight: '600',
  },
})
