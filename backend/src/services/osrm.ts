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

type OsrmErrorResponse = {
  code?: string
  message?: string
}

const OSRM_URL = process.env.OSRM_URL ?? 'http://localhost:5000'

/**
 * A route could not be produced for these specific coordinates — OSRM could
 * not snap one of them to a road, or no drivable path connects them. This is
 * a bad-input condition, not an outage, and must not be reported as one.
 */
export class NoRouteError extends Error {
  readonly code: string

  constructor(code: string, message: string) {
    super(message)
    this.name = 'NoRouteError'
    this.code = code
  }
}

/** OSRM itself is unreachable or failing. */
export class OsrmUnavailableError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'OsrmUnavailableError'
  }
}

export async function getRoute(
  pickup: { lat: number; lng: number },
  dropoff: { lat: number; lng: number },
): Promise<{ distanceKm: number; durationMin: number; polyline: RouteGeometry }> {
  const url = `${OSRM_URL}/route/v1/driving/`
    + `${pickup.lng},${pickup.lat};${dropoff.lng},${dropoff.lat}`
    + '?overview=full&geometries=geojson'

  let res: Response

  try {
    res = await fetch(url)
  } catch (error) {
    console.error('[service:osrm:getRoute] unreachable', error)
    throw new OsrmUnavailableError('OSRM is unreachable')
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as OsrmErrorResponse
    const code = body.code ?? 'Unknown'

    // Log the coordinates: without them this failure is undiagnosable.
    console.error(
      '[service:osrm:getRoute]',
      `status=${res.status} code=${code}`,
      `pickup=${pickup.lat},${pickup.lng} dropoff=${dropoff.lat},${dropoff.lng}`,
    )

    // The request URL is built here from already-validated numbers, so a 400
    // is always about the coordinates themselves — unsnappable to a road,
    // unconnected, or out of range. Anything else is a real service fault.
    if (res.status === 400) {
      throw new NoRouteError(code, body.message ?? 'No route found for these locations')
    }

    throw new OsrmUnavailableError(`OSRM error: ${res.status}`)
  }

  const data = (await res.json()) as OsrmRouteResponse
  const route = data.routes[0]

  if (!route) {
    throw new NoRouteError('NoRoute', 'OSRM returned no route')
  }

  return {
    distanceKm: route.distance / 1000,
    durationMin: route.duration / 60,
    polyline: route.geometry,
  }
}
