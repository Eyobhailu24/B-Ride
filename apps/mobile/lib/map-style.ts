/**
 * Minimal light map styling: desaturated land, muted roads, points of interest
 * suppressed so vehicle markers and the route line stay the focus.
 */
export const MAP_STYLE = [
  {
    featureType: 'poi',
    elementType: 'labels',
    stylers: [{ visibility: 'off' }],
  },
  {
    featureType: 'transit',
    stylers: [{ visibility: 'off' }],
  },
  {
    featureType: 'road',
    elementType: 'labels.icon',
    stylers: [{ visibility: 'off' }],
  },
  {
    featureType: 'landscape',
    elementType: 'geometry',
    stylers: [{ color: '#f5f5f5' }],
  },
  {
    featureType: 'road.highway',
    elementType: 'geometry.fill',
    stylers: [{ color: '#ffffff' }],
  },
  {
    featureType: 'road.arterial',
    elementType: 'geometry.fill',
    stylers: [{ color: '#ffffff' }],
  },
  {
    featureType: 'road.local',
    elementType: 'geometry.fill',
    stylers: [{ color: '#fafafa' }],
  },
  {
    featureType: 'water',
    elementType: 'geometry',
    stylers: [{ color: '#d9e6ef' }],
  },
  {
    featureType: 'administrative',
    elementType: 'geometry.stroke',
    stylers: [{ color: '#e4e4e7' }],
  },
]

/** Region padding so the route is framed above the bottom sheet. */
export function edgePaddingForSheet(sheetHeight: number): {
  top: number
  right: number
  bottom: number
  left: number
} {
  return {
    top: 90,
    right: 60,
    bottom: Math.round(sheetHeight) + 40,
    left: 60,
  }
}
