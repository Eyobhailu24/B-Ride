import { Pressable, Text, View } from 'react-native'

type Segment<T extends string> = {
  value: T
  label: string
}

type SegmentedControlProps<T extends string> = {
  segments: Segment<T>[]
  value: T
  onChange: (value: T) => void
  label?: string
}

export function SegmentedControl<T extends string>({
  segments,
  value,
  onChange,
  label,
}: SegmentedControlProps<T>): React.JSX.Element {
  return (
    <View className="w-full gap-1.5">
      {label ? (
        <Text className="text-[13px] font-medium text-muted">{label}</Text>
      ) : null}

      <View className="flex-row rounded-tile bg-surface-sunken p-1">
        {segments.map((segment) => {
          const isActive = segment.value === value

          return (
            <Pressable
              key={segment.value}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              onPress={() => { onChange(segment.value) }}
              className={[
                'flex-1 items-center justify-center rounded-[9px] py-2.5',
                isActive ? 'bg-surface shadow-sm' : '',
              ].join(' ')}
            >
              <Text
                numberOfLines={1}
                className={[
                  'text-[14px]',
                  isActive ? 'font-semibold text-ink' : 'font-medium text-muted',
                ].join(' ')}
              >
                {segment.label}
              </Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}
