import { router } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import { Avatar, Button, Card, ErrorText, Input, ListRow } from './ui'
import { LanguageToggle } from './LanguageToggle'
import { useI18n } from '../hooks/use-i18n'
import { apiRequest } from '../lib/api'
import { useAuthStore } from '../store/auth-store'
import type { AuthUser } from '../types/user'

type ProfileContentProps = {
  /** Extra rows rendered above the account actions, e.g. the driver vehicle link. */
  extraRows?: React.ReactNode
}

export function ProfileContent({ extraRows }: ProfileContentProps): React.JSX.Element {
  const { t } = useI18n()
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)

  const [name, setName] = useState(user?.name ?? '')
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const loadProfile = async (): Promise<void> => {
      try {
        const profile = await apiRequest<AuthUser>('/users/profile')
        setName(profile.name ?? '')
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : t('profile'))
      }
    }

    void loadProfile()
  }, [t])

  const handleSave = useCallback(async (): Promise<void> => {
    setError(null)
    setMessage(null)

    if (name.trim().length < 2) {
      setError(t('invalidName'))
      return
    }

    setSaving(true)

    try {
      await apiRequest<AuthUser>('/users/profile', {
        method: 'PATCH',
        body: JSON.stringify({ name: name.trim() }),
      })
      setMessage(t('save'))
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : t('save'))
    } finally {
      setSaving(false)
    }
  }, [name, t])

  const handleLogout = useCallback(async (): Promise<void> => {
    await logout()
    router.replace('/(auth)/welcome')
  }, [logout])

  return (
    <View className="gap-6 pb-4">
      <View className="flex-row items-center gap-4 pt-2">
        <Avatar name={name || user?.name || null} size="lg" />
        <View className="flex-1 gap-1">
          <Text className="text-title font-black text-ink" numberOfLines={1}>
            {name || t('account')}
          </Text>
          <Text className="text-[14px] text-muted">
            {/* Phone is displayed without the +251 prefix per the localisation rules. */}
            {user?.phone?.replace('+251', '0') ?? ''}
          </Text>
        </View>
      </View>

      <Card>
        <View className="gap-4">
          <Input
            label={t('fullName')}
            value={name}
            onChangeText={setName}
            placeholder={t('fullNamePlaceholder')}
            autoCapitalize="words"
            maxLength={100}
          />

          <ErrorText message={error} />
          {message ? (
            <Text className="text-[13px] text-brand-700">{message}</Text>
          ) : null}

          <Button
            label={t('save')}
            loading={saving}
            onPress={() => { void handleSave() }}
          />
        </View>
      </Card>

      <View className="gap-2">
        <Text className="text-[13px] font-medium text-muted">{t('language')}</Text>
        <View className="self-start">
          <LanguageToggle />
        </View>
      </View>

      {extraRows ? <View className="rounded-card border border-line px-4">{extraRows}</View> : null}

      <View className="rounded-card border border-line px-4">
        <ListRow
          icon="log-out-outline"
          title={t('logout')}
          destructive
          onPress={() => { void handleLogout() }}
        />
      </View>
    </View>
  )
}
