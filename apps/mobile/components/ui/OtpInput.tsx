import { useRef, useState } from 'react'
import { Pressable, Text, TextInput, View } from 'react-native'

type OtpInputProps = {
  value: string
  onChangeText: (value: string) => void
  length?: number
  error?: string | null
  autoFocus?: boolean
}

/**
 * Segmented code entry. A single hidden TextInput holds the real value while
 * the boxes are presentational, which keeps paste and autofill working.
 */
export function OtpInput({
  value,
  onChangeText,
  length = 6,
  error,
  autoFocus = true,
}: OtpInputProps): React.JSX.Element {
  const inputRef = useRef<TextInput>(null)
  const [focused, setFocused] = useState(false)

  const cells = Array.from({ length }, (_, index) => index)

  return (
    <View className="w-full gap-2">
      <Pressable
        className="w-full flex-row justify-between"
        onPress={() => { inputRef.current?.focus() }}
      >
        {cells.map((index) => {
          const char = value[index] ?? ''
          const isActive = focused && index === Math.min(value.length, length - 1)

          return (
            <View
              key={index}
              className={[
                'h-14 w-[15%] items-center justify-center rounded-tile border',
                error
                  ? 'border-danger bg-surface-muted'
                  : (isActive ? 'border-ink bg-surface' : 'border-line bg-surface-muted'),
              ].join(' ')}
            >
              <Text className="text-xl font-bold text-ink">{char}</Text>
            </View>
          )
        })}
      </Pressable>

      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={(next) => { onChangeText(next.replace(/[^0-9]/g, '').slice(0, length)) }}
        keyboardType="number-pad"
        maxLength={length}
        autoFocus={autoFocus}
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        onFocus={() => { setFocused(true) }}
        onBlur={() => { setFocused(false) }}
        className="absolute h-14 w-full opacity-0"
      />

      {error ? <Text className="text-[13px] text-danger">{error}</Text> : null}
    </View>
  )
}
