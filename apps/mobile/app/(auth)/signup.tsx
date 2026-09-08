import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { AuthHeader } from '../../components/ui/AuthHeader'
import { Button, ErrorText, Input, PhoneInput, Screen } from '../../components/ui'
import { useI18n } from '../../hooks/use-i18n'
import { ApiError } from '../../lib/api'
import { requestOtp, toE164 } from '../../lib/auth-api'

export default function SignupScreen(): React.JSX.Element {
  const { t } = useI18n()
  const [name, setName] = useState('')
  const [digits, setDigits] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [alreadyRegistered, setAlreadyRegistered] = useState(false)
  const [loading, setLoading] = useState(false)

  const isComplete = name.trim().length >= 2 && digits.length === 9

  const handleContinue = async (): Promise<void> => {
    setError(null)
    setAlreadyRegistered(false)

    if (name.trim().length < 2) {
      setError(t('invalidName'))
      return
    }

    if (!/^[0-9]{9}$/.test(digits)) {
      setError(t('invalidPhone'))
      return
    }

    const phone = toE164(digits)

    try {
      setLoading(true)
      await requestOtp(phone, 'signup')
      router.push({
        pathname: '/(auth)/otp',
        params: { phone, mode: 'signup', name: name.trim() },
      })
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 409) {
        setAlreadyRegistered(true)
        setError(t('accountExists'))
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
          disabled={!isComplete}
          onPress={() => { void handleContinue() }}
        />
      }
    >
      <AuthHeader
        title={t('createAccount')}
        subtitle={t('signUpSubtitle')}
        onBack={() => { router.back() }}
      />

      <View className="gap-4">
        <Input
          label={t('fullName')}
          value={name}
          onChangeText={setName}
          placeholder={t('fullNamePlaceholder')}
          autoCapitalize="words"
          maxLength={100}
          autoFocus
        />

        <PhoneInput
          label={t('phoneNumber')}
          value={digits}
          onChangeText={setDigits}
        />

        <ErrorText message={error} />

        {alreadyRegistered ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => { router.replace('/(auth)/login') }}
          >
            <Text className="text-[15px] font-semibold text-ink underline">
              {t('logInInstead')}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </Screen>
  )
}
