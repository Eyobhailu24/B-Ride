export type UserRole = 'rider' | 'driver' | 'admin'

export type AuthUser = {
  id: string
  phone: string
  name: string | null
  role: UserRole
}

export type AuthTokens = {
  accessToken: string
  refreshToken: string
}

export type AuthResponse = AuthTokens & {
  user: AuthUser
}
