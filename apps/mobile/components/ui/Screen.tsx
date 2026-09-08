import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

type ScreenProps = {
  children: React.ReactNode
  /** Set false for map screens that manage their own full-bleed layout. */
  scroll?: boolean
  padded?: boolean
  edges?: { top?: boolean; bottom?: boolean }
  refreshing?: boolean
  onRefresh?: () => void
  footer?: React.ReactNode
}

/**
 * Every non-map screen renders through this. It supplies the safe-area
 * padding and the vertical scrolling that the old fixed-height panels
 * lacked, so content can never clip on a small device.
 */
export function Screen({
  children,
  scroll = true,
  padded = true,
  edges,
  refreshing,
  onRefresh,
  footer,
}: ScreenProps): React.JSX.Element {
  const insets = useSafeAreaInsets()
  const topInset = edges?.top === false ? 0 : insets.top
  const bottomInset = edges?.bottom === false ? 0 : insets.bottom

  const body = scroll ? (
    <ScrollView
      className={padded ? 'flex-1 px-5' : 'flex-1'}
      contentContainerStyle={{ paddingTop: topInset + 8, paddingBottom: bottomInset + 24 }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      refreshControl={
        onRefresh
          ? <RefreshControl refreshing={refreshing ?? false} onRefresh={onRefresh} tintColor="#0D0D0D" />
          : undefined
      }
    >
      {children}
    </ScrollView>
  ) : (
    <View
      className={padded ? 'flex-1 px-5' : 'flex-1'}
      style={{ paddingTop: topInset, paddingBottom: bottomInset }}
    >
      {children}
    </View>
  )

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-surface"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {body}
      {footer ? (
        <View
          className="border-t border-line bg-surface px-5 pt-3"
          style={{ paddingBottom: bottomInset + 12 }}
        >
          {footer}
        </View>
      ) : null}
    </KeyboardAvoidingView>
  )
}
