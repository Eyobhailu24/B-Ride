import { Polyline } from 'react-native-maps'
import type { RouteGeometry } from '../../types/trip'

type RoutePolylineProps = {
  polyline: RouteGeometry | null
  strokeColor?: string
  strokeWidth?: number
}

export function RoutePolyline({
  polyline,
  strokeColor = '#15803D',
  strokeWidth = 4,
}: RoutePolylineProps): React.JSX.Element | null {
  if (!polyline) {
    return null
  }

  const coordinates = polyline.coordinates.map(([lng, lat]) => ({
    latitude: lat,
    longitude: lng,
  }))

  return (
    <Polyline
      coordinates={coordinates}
      strokeColor={strokeColor}
      strokeWidth={strokeWidth}
    />
  )
}

