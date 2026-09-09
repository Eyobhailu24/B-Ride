import { Ionicons } from '@expo/vector-icons'
import { View } from 'react-native'
import { Marker } from 'react-native-maps'

type LatLng = {
  latitude: number
  longitude: number
}

const vehicleIcon: Record<'bajaj' | 'taxi' | 'car', keyof typeof Ionicons.glyphMap> = {
  bajaj: 'bicycle',
  taxi: 'car-sport',
  car: 'car',
}

/**
 * tracksViewChanges is disabled after mount: leaving it on re-rasterises every
 * custom marker on each render, which is the main cause of map jank once a
 * handful of drivers are on screen.
 */
export function VehicleMarker({
  coordinate,
  bearing,
  vehicleType,
  identifier,
}: {
  coordinate: LatLng
  bearing: number
  vehicleType: 'bajaj' | 'taxi' | 'car'
  identifier: string
}): React.JSX.Element {
  return (
    <Marker
      identifier={identifier}
      coordinate={coordinate}
      rotation={bearing}
      anchor={{ x: 0.5, y: 0.5 }}
      flat
      tracksViewChanges={false}
    >
      <View className="h-8 w-8 items-center justify-center rounded-lg bg-ink shadow-md">
        <Ionicons name={vehicleIcon[vehicleType]} size={17} color="#FFFFFF" />
      </View>
    </Marker>
  )
}

export function PlacePin({
  coordinate,
  variant,
  identifier,
}: {
  coordinate: LatLng
  variant: 'pickup' | 'dropoff'
  identifier: string
}): React.JSX.Element {
  const isPickup = variant === 'pickup'

  return (
    <Marker
      identifier={identifier}
      coordinate={coordinate}
      anchor={{ x: 0.5, y: 0.5 }}
      tracksViewChanges={false}
    >
      {isPickup ? (
        <View className="h-5 w-5 items-center justify-center rounded-full bg-white shadow-md">
          <View className="h-2.5 w-2.5 rounded-full bg-brand-600" />
        </View>
      ) : (
        <View className="h-5 w-5 items-center justify-center rounded-[4px] bg-white shadow-md">
          <View className="h-2.5 w-2.5 rounded-[2px] bg-ink" />
        </View>
      )}
    </Marker>
  )
}
