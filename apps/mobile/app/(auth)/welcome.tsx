import { router } from 'expo-router'
import { Text, View } from 'react-native'
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { LanguageToggle } from '../../components/LanguageToggle'
import { Button } from '../../components/ui'
import { useI18n } from '../../hooks/use-i18n'

export default function WelcomeScreen(): React.JSX.Element {
  const { t } = useI18n()
  const insets = useSafeAreaInsets()

  return (
    <View
      className="flex-1 justify-between bg-ink px-6"
      style={{ paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }}
    >
      <Animated.View entering={FadeInDown.duration(420)} className="items-start gap-6">
        <View className="h-16 w-16 items-center justify-center rounded-card bg-brand-600">
          <Text className="text-3xl font-black text-white">B</Text>
        </View>
        <View className="gap-2">
          <Text className="text-display font-black text-white">{t('appName')}</Text>
          <Text className="text-base text-white/60">{t('tagline')}</Text>
        </View>
      </Animated.View>

      <Animated.View entering={FadeInUp.delay(120).duration(420)} className="gap-3">
        <View className="mb-2 self-start">
          <LanguageToggle tone="dark" />
        </View>

        <Button
          label={t('createAccount')}
          size="lg"
          onPress={() => { router.push('/(auth)/signup') }}
        />
        <Button
          label={t('login')}
          size="lg"
          variant="secondary"
          onPress={() => { router.push('/(auth)/login') }}
        />
      </Animated.View>
    </View>
  )
}
