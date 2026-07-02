import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useI18n } from '../hooks/use-i18n'

export function LanguageToggle(): React.JSX.Element {
  const { locale, setLocale, t } = useI18n()

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{t('language')}</Text>
      <View style={styles.row}>
        <Pressable
          style={[styles.button, locale === 'am' ? styles.active : null]}
          onPress={() => { setLocale('am') }}
        >
          <Text style={styles.buttonText}>{t('amharic')}</Text>
        </Pressable>
        <Pressable
          style={[styles.button, locale === 'en' ? styles.active : null]}
          onPress={() => { setLocale('en') }}
        >
          <Text style={styles.buttonText}>{t('english')}</Text>
        </Pressable>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  label: {
    color: '#475569',
    fontSize: 14,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  button: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
  },
  active: {
    backgroundColor: '#DCFCE7',
    borderColor: '#15803D',
  },
  buttonText: {
    color: '#0F172A',
    fontWeight: '600',
  },
})
