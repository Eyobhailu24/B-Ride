import * as Location from 'expo-location'

export type Coordinates = {
  lat: number
  lng: number
}

/**
 * Bishoftu sits at roughly 8.75 N, 38.98 E. A coordinate at 0,0 means the
 * device never got a fix — OSRM cannot snap that to a road and the backend
 * rejects the quote, so treat it as missing rather than passing it on.
 */
export function isUsableCoordinate(coords: Coordinates | null): coords is Coordinates {
  if (!coords) {
    return false
  }

  const { lat, lng } = coords

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return false
  }

  if (Math.abs(lat) < 0.0001 && Math.abs(lng) < 0.0001) {
    return false
  }

  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180
}

/**
 * Best-effort street label for a coordinate. Reverse geocoding is unreliable
 * outside major cities, so callers must render the fallback when this is null.
 */
export async function describeCoordinate(coords: Coordinates): Promise<string | null> {
  try {
    const results = await Location.reverseGeocodeAsync({
      latitude: coords.lat,
      longitude: coords.lng,
    })

    const place = results[0]

    if (!place) {
      return null
    }

    const parts = [
      place.name ?? place.street,
      place.district ?? place.subregion ?? place.city,
    ].filter((part): part is string => typeof part === 'string' && part.trim().length > 0)

    const unique = parts.filter((part, index) => parts.indexOf(part) === index)

    return unique.length > 0 ? unique.join(', ') : null
  } catch (error) {
    console.error('[geo:describeCoordinate]', error)
    return null
  }
}

export function formatCoordinate(coords: Coordinates): string {
  return `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`
}

export function formatDistanceKm(distanceKm: number): string {
  return distanceKm < 1
    ? `${Math.round(distanceKm * 1000)} m`
    : `${distanceKm.toFixed(1)} km`
}

export function formatDurationMin(durationMin: number): string {
  const rounded = Math.max(1, Math.round(durationMin))

  if (rounded < 60) {
    return `${rounded}`
  }

  const hours = Math.floor(rounded / 60)
  const minutes = rounded % 60

  return minutes === 0 ? `${hours} h` : `${hours} h ${minutes}`
}
