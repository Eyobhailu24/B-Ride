import { router } from 'expo-router'
import { useState } from 'react'
import {
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { LanguageToggle } from '../../components/LanguageToggle'
import { PrimaryButton } from '../../components/PrimaryButton'
import { useI18n } from '../../hooks/use-i18n'
import { apiRequest } from '../../lib/api'

export default function PhoneScreen(): React.JSX.Element {
  const { t } = useI18n()
  const [phoneDigits, setPhoneDigits] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleContinue = async (): Promise<void> => {
    setError(null)

    if (!/^[0-9]{9}$/.test(phoneDigits)) {
      setError(t('invalidPhone'))
      return
    }

    const phone = `+251${phoneDigits}`

    try {
      setLoading(true)
      await apiRequest<{ message: string }>('/auth/otp/request', {
        method: 'POST',
        body: JSON.stringify({ phone }),
      })

      router.push({ pathname: '/(auth)/otp', params: { phone } })
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : t('invalidPhone'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.content}>
        <LanguageToggle />
        <Text style={styles.title}>{t('welcome')}</Text>
        <Text style={styles.subtitle}>{t('enterPhone')}</Text>

        <View style={styles.phoneRow}>
          <Text style={styles.prefix}>+251</Text>
          <TextInput
            style={styles.input}
            keyboardType="number-pad"
            maxLength={9}
            placeholder="911234567"
            value={phoneDigits}
            onChangeText={setPhoneDigits}
          />
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <PrimaryButton
          label={loading ? t('sending') : t('sendOtp')}
          onPress={() => { void handleContinue() }}
          disabled={loading}
        />
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    gap: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0F172A',
  },
  subtitle: {
    fontSize: 15,
    color: '#475569',
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  prefix: {
    fontSize: 18,
    fontWeight: '600',
    color: '#0F172A',
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 18,
    backgroundColor: '#FFFFFF',
  },
  error: {
    color: '#DC2626',
  },
})
