import { getAuthToken, getRefreshToken, saveTokens } from './auth'
import { API_URL } from './constants'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

type RefreshResponse = {
  accessToken: string
  refreshToken: string
}

// A single in-flight refresh shared by every caller, so a burst of parallel
// 401s produces one refresh rather than one per request.
let refreshInFlight: Promise<string | null> | null = null

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = await getRefreshToken()

  if (!refreshToken) {
    return null
  }

  const res = await fetch(`${API_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  })

  if (!res.ok) {
    return null
  }

  const tokens = await res.json() as RefreshResponse
  await saveTokens(tokens.accessToken, tokens.refreshToken)

  return tokens.accessToken
}

function refreshOnce(): Promise<string | null> {
  refreshInFlight ??= refreshAccessToken().finally(() => {
    refreshInFlight = null
  })

  return refreshInFlight
}

async function send(path: string, options: RequestInit, token: string | null): Promise<Response> {
  return fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = await getAuthToken()
  let res = await send(path, options, token)

  // Access tokens last 24h while refresh tokens last 30d. Without this the
  // app logged people out silently once a day.
  if (res.status === 401 && token) {
    const nextToken = await refreshOnce()

    if (nextToken) {
      res = await send(path, options, nextToken)
    }
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { message?: string }
    throw new ApiError(res.status, body.message ?? `API error ${res.status}`)
  }

  return res.json() as Promise<T>
}
