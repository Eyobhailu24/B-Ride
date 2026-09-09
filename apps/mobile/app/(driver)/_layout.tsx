import { Ionicons } from '@expo/vector-icons'
import { Tabs } from 'expo-router'
import { useI18n } from '../../hooks/use-i18n'

export default function DriverLayout(): React.JSX.Element {
  const { t } = useI18n()

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#0D0D0D',
        tabBarInactiveTintColor: '#9A9AA2',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: '#E4E4E7',
          height: 62,
          paddingTop: 6,
          paddingBottom: 8,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('drive'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="car-sport" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="earnings"
        options={{
          title: t('earnings'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="wallet-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: t('account'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person-circle-outline" size={size} color={color} />
          ),
        }}
      />

      {/* Flow screens stay out of the tab bar. */}
      <Tabs.Screen name="vehicle" options={{ href: null }} />
      <Tabs.Screen name="incoming" options={{ href: null }} />
      <Tabs.Screen name="active" options={{ href: null }} />
    </Tabs>
  )
}
