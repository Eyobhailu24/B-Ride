import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import {
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { PrimaryButton } from '../../components/PrimaryButton'
import { useI18n } from '../../hooks/use-i18n'
import { apiRequest } from '../../lib/api'
import { useAuthStore } from '../../store/auth-store'
import type { AuthResponse } from '../../types/user'

export default function OtpScreen(): React.JSX.Element {
  const { phone } = useLocalSearchParams<{ phone: string }>()
  const { t } = useI18n()
  const setAuth = useAuthStore((state) => state.setAuth)
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleVerify = async (): Promise<void> => {
    setError(null)

    if (!phone || !/^[0-9]{6}$/.test(code)) {
      setError(t('invalidOtp'))
      return
    }

    try {
      setLoading(true)
      const response = await apiRequest<AuthResponse>('/auth/otp/verify', {
        method: 'POST',
        body: JSON.stringify({ phone, code }),
      })

      await setAuth(response.accessToken, response.refreshToken, response.user)
      router.replace('/')
    } catch (verifyError) {
      setError(verifyError instanceof Error ? verifyError.message : t('invalidOtp'))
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
        <Text style={styles.title}>{t('verifyOtp')}</Text>
        <Text style={styles.subtitle}>{t('sentTo', { phone: phone ?? '' })}</Text>

        <TextInput
          style={styles.input}
          keyboardType="number-pad"
          maxLength={6}
          placeholder="123456"
          value={code}
          onChangeText={setCode}
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <PrimaryButton
          label={loading ? t('verifying') : t('verify')}
          onPress={() => { void handleVerify() }}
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
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 24,
    letterSpacing: 8,
    textAlign: 'center',
    backgroundColor: '#FFFFFF',
  },
  error: {
    color: '#DC2626',
  },
})
