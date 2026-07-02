export type RouteGeometry = {
  type: 'LineString'
  coordinates: [number, number][]
}

type OsrmRouteResponse = {
  routes: Array<{
    distance: number
    duration: number
    geometry: RouteGeometry
  }>
}

const OSRM_URL = process.env.OSRM_URL ?? 'http://localhost:5000'

export async function getRoute(
  pickup: { lat: number; lng: number },
  dropoff: { lat: number; lng: number },
): Promise<{ distanceKm: number; durationMin: number; polyline: RouteGeometry }> {
  const url = `${OSRM_URL}/route/v1/driving/`
    + `${pickup.lng},${pickup.lat};${dropoff.lng},${dropoff.lat}`
    + '?overview=full&geometries=geojson'

  const res = await fetch(url)

  if (!res.ok) {
    throw new Error(`OSRM error: ${res.status}`)
  }

  const data = (await res.json()) as OsrmRouteResponse
  const route = data.routes[0]

  if (!route) {
    throw new Error('OSRM returned no route')
  }

  return {
    distanceKm: route.distance / 1000,
    durationMin: route.duration / 60,
    polyline: route.geometry,
  }
}
