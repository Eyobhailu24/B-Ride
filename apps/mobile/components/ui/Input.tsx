import { useState } from 'react'
import { Text, TextInput, View } from 'react-native'

type InputProps = {
  label?: string
  value: string
  onChangeText: (value: string) => void
  placeholder?: string
  keyboardType?: 'default' | 'number-pad' | 'phone-pad'
  autoCapitalize?: 'none' | 'words'
  maxLength?: number
  editable?: boolean
  error?: string | null
  autoFocus?: boolean
}

export function Input({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = 'default',
  autoCapitalize = 'none',
  maxLength,
  editable = true,
  error,
  autoFocus = false,
}: InputProps): React.JSX.Element {
  const [focused, setFocused] = useState(false)

  return (
    <View className="w-full gap-1.5">
      {label ? (
        <Text className="text-[13px] font-medium text-muted">{label}</Text>
      ) : null}

      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#9A9AA2"
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        maxLength={maxLength}
        editable={editable}
        autoFocus={autoFocus}
        onFocus={() => { setFocused(true) }}
        onBlur={() => { setFocused(false) }}
        className={[
          'rounded-tile border px-4 py-3.5 text-base text-ink',
          editable ? 'bg-surface-muted' : 'bg-surface-sunken text-muted',
          error ? 'border-danger' : (focused ? 'border-ink' : 'border-line'),
        ].join(' ')}
      />

      {error ? <Text className="text-[13px] text-danger">{error}</Text> : null}
    </View>
  )
}

type PhoneInputProps = {
  label?: string
  value: string
  onChangeText: (value: string) => void
  error?: string | null
  editable?: boolean
  autoFocus?: boolean
}

/**
 * Ethiopian numbers only. The +251 prefix is fixed and never typed, matching
 * the localisation rule in AGENTS.md: store with the country code, show without.
 */
export function PhoneInput({
  label,
  value,
  onChangeText,
  error,
  editable = true,
  autoFocus = false,
}: PhoneInputProps): React.JSX.Element {
  const [focused, setFocused] = useState(false)

  return (
    <View className="w-full gap-1.5">
      {label ? (
        <Text className="text-[13px] font-medium text-muted">{label}</Text>
      ) : null}

      <View
        className={[
          'flex-row items-center rounded-tile border',
          editable ? 'bg-surface-muted' : 'bg-surface-sunken',
          error ? 'border-danger' : (focused ? 'border-ink' : 'border-line'),
        ].join(' ')}
      >
        <View className="border-r border-line px-4 py-3.5">
          <Text className="text-base font-semibold text-ink">+251</Text>
        </View>
        <TextInput
          value={value}
          onChangeText={(next) => { onChangeText(next.replace(/[^0-9]/g, '')) }}
          placeholder="911234567"
          placeholderTextColor="#9A9AA2"
          keyboardType="number-pad"
          maxLength={9}
          editable={editable}
          autoFocus={autoFocus}
          onFocus={() => { setFocused(true) }}
          onBlur={() => { setFocused(false) }}
          className="flex-1 px-4 py-3.5 text-base tracking-wider text-ink"
        />
      </View>

      {error ? <Text className="text-[13px] text-danger">{error}</Text> : null}
    </View>
  )
}
