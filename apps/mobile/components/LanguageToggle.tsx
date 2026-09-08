import { Pressable, Text, View } from 'react-native'
import { useI18n } from '../hooks/use-i18n'

type LanguageToggleProps = {
  /** 'dark' renders for a dark background, e.g. the welcome screen. */
  tone?: 'light' | 'dark'
}

export function LanguageToggle({ tone = 'light' }: LanguageToggleProps): React.JSX.Element {
  const { locale, setLocale } = useI18n()
  const isDark = tone === 'dark'

  const options = [
    { value: 'am' as const, label: 'አማርኛ' },
    { value: 'en' as const, label: 'English' },
  ]

  return (
    <View
      className={[
        'flex-row rounded-full p-1',
        isDark ? 'bg-white/10' : 'bg-surface-sunken',
      ].join(' ')}
    >
      {options.map((option) => {
        const isActive = locale === option.value

        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
            onPress={() => { setLocale(option.value) }}
            className={[
              'rounded-full px-3.5 py-1.5',
              isActive ? (isDark ? 'bg-white' : 'bg-surface') : '',
            ].join(' ')}
          >
            <Text
              className={[
                'text-[13px] font-semibold',
                isActive
                  ? (isDark ? 'text-ink' : 'text-ink')
                  : (isDark ? 'text-white/70' : 'text-muted'),
              ].join(' ')}
            >
              {option.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}
