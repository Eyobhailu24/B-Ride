import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { AuthHeader } from '../../components/ui/AuthHeader'
import { Button, ErrorText, PhoneInput, Screen } from '../../components/ui'
import { useI18n } from '../../hooks/use-i18n'
import { ApiError } from '../../lib/api'
import { requestOtp, toE164 } from '../../lib/auth-api'

export default function LoginScreen(): React.JSX.Element {
  const { t } = useI18n()
  const [digits, setDigits] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notRegistered, setNotRegistered] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleContinue = async (): Promise<void> => {
    setError(null)
    setNotRegistered(false)

    if (!/^[0-9]{9}$/.test(digits)) {
      setError(t('invalidPhone'))
      return
    }

    const phone = toE164(digits)

    try {
      setLoading(true)
      await requestOtp(phone, 'login')
      router.push({ pathname: '/(auth)/otp', params: { phone, mode: 'login' } })
    } catch (requestError) {
      // 404 means the number has no account, which is a routing hint rather
      // than a failure — offer to switch to signup.
      if (requestError instanceof ApiError && requestError.status === 404) {
        setNotRegistered(true)
        setError(t('noAccountFound'))
        return
      }

      if (requestError instanceof ApiError && requestError.status === 429) {
        setError(t('tooManyRequests'))
        return
      }

      setError(requestError instanceof Error ? requestError.message : t('sending'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Screen
      footer={
        <Button
          label={t('continueLabel')}
          size="lg"
          loading={loading}
          disabled={digits.length !== 9}
          onPress={() => { void handleContinue() }}
        />
      }
    >
      <AuthHeader
        title={t('login')}
        subtitle={t('logInToContinue')}
        onBack={() => { router.back() }}
      />

      <View className="gap-4">
        <PhoneInput
          label={t('phoneNumber')}
          value={digits}
          onChangeText={setDigits}
          autoFocus
        />

        <ErrorText message={error} />

        {notRegistered ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => { router.replace('/(auth)/signup') }}
          >
            <Text className="text-[15px] font-semibold text-ink underline">
              {t('signUpInstead')}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </Screen>
  )
}
