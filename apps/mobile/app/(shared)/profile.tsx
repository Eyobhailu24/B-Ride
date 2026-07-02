import { useEffect, useState } from 'react'
import { StyleSheet, Text, TextInput, View } from 'react-native'
import { ConnectionBanner } from '../../components/ConnectionBanner'
import { LanguageToggle } from '../../components/LanguageToggle'
import { PrimaryButton } from '../../components/PrimaryButton'
import { useI18n } from '../../hooks/use-i18n'
import { apiRequest } from '../../lib/api'

type ProfileResponse = {
  id: string
  phone: string
  name: string | null
  role: 'rider' | 'driver' | 'admin'
}

export default function ProfileScreen(): React.JSX.Element {
  const { t } = useI18n()

  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [phone, setPhone] = useState<string>('')
  const [name, setName] = useState<string>('')

  useEffect(() => {
    let cancelled = false

    const load = async (): Promise<void> => {
      try {
        setError(null)
        const profile = await apiRequest<ProfileResponse>('/users/profile')
        if (cancelled) return
        setPhone(profile.phone)
        setName(profile.name ?? '')
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : t('requesting'))
        }
      }
    }

    void load()

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleSave = async (): Promise<void> => {
    try {
      setLoading(true)
      setMessage(null)
      setError(null)
      const updated = await apiRequest<ProfileResponse>('/users/profile', {
        method: 'PATCH',
        body: JSON.stringify({ name }),
      })
      setName(updated.name ?? '')
      setMessage(t('saveProfile'))
    } catch (err) {
      setError(err instanceof Error ? err.message : t('requesting'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <View style={styles.container}>
      <ConnectionBanner />
      <LanguageToggle />

      <View style={styles.panel}>
        <Text style={styles.heading}>{t('profile')}</Text>

        <Text style={styles.label}>{t('phone')}</Text>
        <TextInput
          style={[styles.input, styles.readOnly]}
          value={phone}
          editable={false}
        />

        <Text style={styles.label}>{t('name')}</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}
        {message ? <Text style={styles.message}>{message}</Text> : null}

        <PrimaryButton
          label={loading ? t('requesting') : t('save')}
          onPress={() => { void handleSave() }}
          disabled={loading || name.trim().length === 0}
        />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    padding: 16,
    gap: 12,
  },
  panel: {
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  heading: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0F172A',
  },
  label: {
    color: '#475569',
    fontWeight: '700',
  },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
  },
  readOnly: {
    opacity: 0.85,
  },
  error: {
    color: '#DC2626',
  },
  message: {
    color: '#065F46',
    fontWeight: '700',
  },
})

