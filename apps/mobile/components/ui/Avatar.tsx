import { Ionicons } from '@expo/vector-icons'
import { Text, View } from 'react-native'

type AvatarProps = {
  name: string | null
  size?: 'sm' | 'md' | 'lg'
}

const sizeStyles = {
  sm: { box: 'h-9 w-9', text: 'text-[13px]', icon: 16 },
  md: { box: 'h-12 w-12', text: 'text-base', icon: 20 },
  lg: { box: 'h-20 w-20', text: 'text-2xl', icon: 30 },
}

function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')
}

export function Avatar({ name, size = 'md' }: AvatarProps): React.JSX.Element {
  const style = sizeStyles[size]
  const initials = name ? initialsOf(name) : ''

  return (
    <View className={`items-center justify-center rounded-full bg-ink ${style.box}`}>
      {initials ? (
        <Text className={`font-bold text-white ${style.text}`}>{initials}</Text>
      ) : (
        <Ionicons name="person" size={style.icon} color="#FFFFFF" />
      )}
    </View>
  )
}

export function Rating({ value }: { value: number }): React.JSX.Element {
  return (
    <View className="flex-row items-center gap-1">
      <Ionicons name="star" size={13} color="#0D0D0D" />
      <Text className="text-[13px] font-semibold text-ink">{value.toFixed(2)}</Text>
    </View>
  )
}
