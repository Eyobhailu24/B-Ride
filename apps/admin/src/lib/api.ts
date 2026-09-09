import { notifyClientStoreChange } from './client-store'

const TOKEN_KEY = 'admin_access_token'
const REFRESH_KEY = 'admin_refresh_token'
const USER_KEY = 'admin_user'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function getApiUrl(): string {
  return process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000'
}

function readStorage(key: string): string | null {
  if (typeof window === 'undefined') {
    return null
  }

  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function getAccessToken(): string | null {
  return readStorage(TOKEN_KEY)
}

export function getRefreshToken(): string | null {
  return readStorage(REFRESH_KEY)
}

export function saveAuth(
  accessToken: string,
  refreshToken: string,
  user: unknown,
): void {
  try {
    localStorage.setItem(TOKEN_KEY, accessToken)
    localStorage.setItem(REFRESH_KEY, refreshToken)
    localStorage.setItem(USER_KEY, JSON.stringify(user))
    notifyClientStoreChange()
  } catch {
    // A blocked storage means the session simply will not persist.
  }
}

export function clearAuth(): void {
  try {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(REFRESH_KEY)
    localStorage.removeItem(USER_KEY)
  } catch {
    // Nothing to clear.
  }
}

export function getStoredUser<T>(): T | null {
  const raw = readStorage(USER_KEY)

  if (!raw) {
    return null
  }

  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

type RefreshResponse = {
  accessToken: string
  refreshToken: string
}

// One shared refresh so a burst of parallel 401s does not fan out.
let refreshInFlight: Promise<string | null> | null = null

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = getRefreshToken()

  if (!refreshToken) {
    return null
  }

  const res = await fetch(`${getApiUrl()}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  })

  if (!res.ok) {
    return null
  }

  const tokens = await res.json() as RefreshResponse

  try {
    localStorage.setItem(TOKEN_KEY, tokens.accessToken)
    localStorage.setItem(REFRESH_KEY, tokens.refreshToken)
  } catch {
    // Ignore: the in-memory token below still completes this request.
  }

  return tokens.accessToken
}

function refreshOnce(): Promise<string | null> {
  refreshInFlight ??= refreshAccessToken().finally(() => {
    refreshInFlight = null
  })

  return refreshInFlight
}

async function send(
  path: string,
  options: RequestInit,
  token: string | null,
): Promise<Response> {
  return fetch(`${getApiUrl()}${path}`, {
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
  const token = getAccessToken()
  let res = await send(path, options, token)

  // Access tokens expire after 24h. The refresh token was stored but never
  // used, so the dashboard hard-logged out once a day with an opaque error.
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
