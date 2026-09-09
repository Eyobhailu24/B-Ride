import { router } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import {
  AuthHeader,
  Button,
  ErrorText,
  Input,
  Screen,
  SegmentedControl,
} from '../../components/ui'
import { useI18n } from '../../hooks/use-i18n'
import { apiRequest } from '../../lib/api'
import { getRefreshToken } from '../../lib/auth'
import { useAuthStore } from '../../store/auth-store'

type VehicleType = 'bajaj' | 'taxi' | 'car'

type DriverProfile = {
  vehicleType: VehicleType
  plateNumber: string
  vehicleMake: string | null
  vehicleModel: string | null
  vehicleColor: string | null
  isApproved: boolean
}

export default function DriverVehicleScreen(): React.JSX.Element {
  const { t } = useI18n()
  const user = useAuthStore((state) => state.user)
  const setAuth = useAuthStore((state) => state.setAuth)

  const [vehicleType, setVehicleType] = useState<VehicleType>('bajaj')
  const [plateNumber, setPlateNumber] = useState('')
  const [make, setMake] = useState('')
  const [model, setModel] = useState('')
  const [color, setColor] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const loadProfile = async (): Promise<void> => {
      try {
        const profile = await apiRequest<DriverProfile>('/drivers/profile')
        setVehicleType(profile.vehicleType)
        setPlateNumber(profile.plateNumber)
        setMake(profile.vehicleMake ?? '')
        setModel(profile.vehicleModel ?? '')
        setColor(profile.vehicleColor ?? '')
      } catch {
        // No profile yet — this is the registration case.
      }
    }

    void loadProfile()
  }, [])

  const handleSave = useCallback(async (): Promise<void> => {
    setError(null)
    setMessage(null)

    if (plateNumber.trim().length === 0) {
      setError(t('plateNumber'))
      return
    }

    setSaving(true)

    try {
      await apiRequest('/drivers/profile', {
        method: 'POST',
        body: JSON.stringify({
          vehicleType,
          plateNumber: plateNumber.trim(),
          vehicleMake: make.trim() || undefined,
          vehicleModel: model.trim() || undefined,
          vehicleColor: color.trim() || undefined,
        }),
      })

      // Saving a vehicle promotes the account to 'driver' server-side, but the
      // current access token still carries the old role until it is refreshed.
      const refreshToken = await getRefreshToken()

      if (refreshToken && user) {
        const tokens = await apiRequest<{ accessToken: string; refreshToken: string }>(
          '/auth/refresh',
          { method: 'POST', body: JSON.stringify({ refreshToken }) },
        )
        await setAuth(tokens.accessToken, tokens.refreshToken, { ...user, role: 'driver' })
      }

      setMessage(t('saveProfile'))
      router.replace('/(driver)')
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : t('saveProfile'))
    } finally {
      setSaving(false)
    }
  }, [color, make, model, plateNumber, setAuth, t, user, vehicleType])

  return (
    <Screen
      footer={
        <Button
          label={t('saveProfile')}
          size="lg"
          loading={saving}
          disabled={plateNumber.trim().length === 0}
          onPress={() => { void handleSave() }}
        />
      }
    >
      <AuthHeader
        title={t('vehicle')}
        subtitle={t('saveProfile')}
        onBack={() => { router.back() }}
      />

      <View className="gap-4">
        <SegmentedControl
          label={t('vehicleType')}
          value={vehicleType}
          onChange={setVehicleType}
          segments={[
            { value: 'bajaj', label: t('bajaj') },
            { value: 'taxi', label: t('taxi') },
            { value: 'car', label: t('car') },
          ]}
        />

        <Input
          label={t('plateNumber')}
          value={plateNumber}
          onChangeText={setPlateNumber}
          placeholder="AA-12345"
          autoCapitalize="none"
          maxLength={20}
        />

        <Input
          label={t('vehicleMake')}
          value={make}
          onChangeText={setMake}
          placeholder="Toyota"
          autoCapitalize="words"
          maxLength={50}
        />

        <Input
          label={t('vehicleModel')}
          value={model}
          onChangeText={setModel}
          placeholder="Corolla"
          autoCapitalize="words"
          maxLength={50}
        />

        <Input
          label={t('vehicleColor')}
          value={color}
          onChangeText={setColor}
          placeholder="White"
          autoCapitalize="words"
          maxLength={30}
        />

        <ErrorText message={error} />
        {message ? (
          <Text className="text-[13px] text-brand-700">{message}</Text>
        ) : null}
      </View>
    </Screen>
  )
}
