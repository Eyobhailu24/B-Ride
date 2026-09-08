import { Ionicons } from '@expo/vector-icons'
import { Pressable, Text, View } from 'react-native'

type CardProps = {
  children: React.ReactNode
  selected?: boolean
  onPress?: () => void
  padded?: boolean
}

export function Card({
  children,
  selected = false,
  onPress,
  padded = true,
}: CardProps): React.JSX.Element {
  const className = [
    'rounded-card border bg-surface',
    padded ? 'p-4' : '',
    selected ? 'border-ink bg-surface-muted' : 'border-line',
  ].join(' ')

  if (!onPress) {
    return <View className={className}>{children}</View>
  }

  return (
    <Pressable accessibilityRole="button" onPress={onPress} className={className}>
      {children}
    </Pressable>
  )
}

type ListRowProps = {
  title: string
  subtitle?: string
  icon?: keyof typeof Ionicons.glyphMap
  trailing?: React.ReactNode
  onPress?: () => void
  destructive?: boolean
}

export function ListRow({
  title,
  subtitle,
  icon,
  trailing,
  onPress,
  destructive = false,
}: ListRowProps): React.JSX.Element {
  const content = (
    <View className="flex-row items-center gap-3 py-3.5">
      {icon ? (
        <View className="h-10 w-10 items-center justify-center rounded-full bg-surface-sunken">
          <Ionicons name={icon} size={18} color={destructive ? '#DC2626' : '#0D0D0D'} />
        </View>
      ) : null}

      <View className="flex-1">
        <Text
          numberOfLines={1}
          className={[
            'text-base font-medium',
            destructive ? 'text-danger' : 'text-ink',
          ].join(' ')}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text numberOfLines={1} className="mt-0.5 text-[13px] text-muted">
            {subtitle}
          </Text>
        ) : null}
      </View>

      {trailing ?? (onPress ? <Ionicons name="chevron-forward" size={18} color="#9A9AA2" /> : null)}
    </View>
  )

  if (!onPress) {
    return content
  }

  return (
    <Pressable accessibilityRole="button" onPress={onPress}>
      {content}
    </Pressable>
  )
}
