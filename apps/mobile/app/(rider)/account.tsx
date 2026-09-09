import { router } from 'expo-router'
import { ProfileContent } from '../../components/ProfileContent'
import { ListRow, Screen } from '../../components/ui'
import { useI18n } from '../../hooks/use-i18n'

export default function RiderAccountScreen(): React.JSX.Element {
  const { t } = useI18n()

  return (
    <Screen>
      <ProfileContent
        extraRows={
          <ListRow
            icon="car-outline"
            title={t('drive')}
            subtitle={t('vehicle')}
            onPress={() => { router.push('/(driver)/vehicle') }}
          />
        }
      />
    </Screen>
  )
}
