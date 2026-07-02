export type UserRole = 'rider' | 'driver' | 'admin'

export type AuthUser = {
  id: string
  phone: string
  name: string | null
  role: UserRole
}
