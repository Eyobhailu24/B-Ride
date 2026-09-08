import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { AuthHeader } from '../../components/ui/AuthHeader'
import { Button, ErrorText, OtpInput, Screen } from '../../components/ui'
import { useI18n } from '../../hooks/use-i18n'
import { ApiError } from '../../lib/api'
import { requestOtp, verifyOtp, type AuthMode } from '../../lib/auth-api'
import { useAuthStore } from '../../store/auth-store'

const RESEND_SECONDS = 30

export default function OtpScreen(): React.JSX.Element {
  const { t } = useI18n()
  const params = useLocalSearchParams<{ phone: string; mode: string; name?: string }>()
  const setAuth = useAuthStore((state) => state.setAuth)

  const phone = params.phone ?? ''
  const mode: AuthMode = params.mode === 'signup' ? 'signup' : 'login'

  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS)

  useEffect(() => {
    if (secondsLeft <= 0) {
      return
    }

    const timer = setTimeout(() => { setSecondsLeft((current) => current - 1) }, 1000)
    return () => { clearTimeout(timer) }
  }, [secondsLeft])

  const handleVerify = async (): Promise<void> => {
    setError(null)

    if (!/^[0-9]{6}$/.test(code)) {
      setError(t('invalidOtp'))
      return
    }

    try {
      setLoading(true)
      const response = await verifyOtp(phone, code, mode, params.name)
      await setAuth(response.accessToken, response.refreshToken, response.user)
      router.replace('/')
    } catch (verifyError) {
      setError(verifyError instanceof Error ? verifyError.message : t('verifying'))
    } finally {
      setLoading(false)
    }
  }

  const handleResend = async (): Promise<void> => {
    setError(null)

    try {
      await requestOtp(phone, mode)
      setSecondsLeft(RESEND_SECONDS)
      setCode('')
    } catch (resendError) {
      if (resendError instanceof ApiError && resendError.status === 429) {
        setError(t('tooManyRequests'))
        return
      }

      setError(resendError instanceof Error ? resendError.message : t('sending'))
    }
  }

  return (
    <Screen
      footer={
        <Button
          label={t('verify')}
          size="lg"
          loading={loading}
          disabled={code.length !== 6}
          onPress={() => { void handleVerify() }}
        />
      }
    >
      <AuthHeader
        title={t('verifyOtp')}
        subtitle={t('sentTo', { phone })}
        onBack={() => { router.back() }}
      />

      <View className="gap-5">
        <OtpInput value={code} onChangeText={setCode} error={error ? '' : null} />

        <ErrorText message={error} />

        <View className="flex-row items-center gap-4">
          {secondsLeft > 0 ? (
            <Text className="text-[14px] text-muted">
              {t('resendIn', { seconds: String(secondsLeft) })}
            </Text>
          ) : (
            <Pressable accessibilityRole="button" onPress={() => { void handleResend() }}>
              <Text className="text-[14px] font-semibold text-ink underline">
                {t('resendCode')}
              </Text>
            </Pressable>
          )}

          <Pressable accessibilityRole="button" onPress={() => { router.back() }}>
            <Text className="text-[14px] font-semibold text-muted underline">
              {t('changeNumber')}
            </Text>
          </Pressable>
        </View>
      </View>
    </Screen>
  )
}
