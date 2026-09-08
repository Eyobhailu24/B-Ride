import { Ionicons } from '@expo/vector-icons'
import { Pressable, Text, View } from 'react-native'

type AuthHeaderProps = {
  title: string
  subtitle?: string
  onBack?: () => void
}

export function AuthHeader({ title, subtitle, onBack }: AuthHeaderProps): React.JSX.Element {
  return (
    <View className="gap-5 pb-6">
      {onBack ? (
        <Pressable
          accessibilityRole="button"
          onPress={onBack}
          hitSlop={12}
          className="h-10 w-10 items-center justify-center rounded-full bg-surface-sunken"
        >
          <Ionicons name="arrow-back" size={20} color="#0D0D0D" />
        </Pressable>
      ) : null}

      <View className="gap-1.5">
        <Text className="text-title font-black text-ink">{title}</Text>
        {subtitle ? <Text className="text-[15px] text-muted">{subtitle}</Text> : null}
      </View>
    </View>
  )
}
