import { getApiInstance } from './api'
import { User, LoginResponse } from '@/types'

const AUTH_TOKEN_KEY = 'auth_token'
const AUTH_USER_KEY = 'auth_user'

export const authService = {
  async login(username: string, password: string): Promise<LoginResponse> {
    const api = getApiInstance()
    const response = await api.post<LoginResponse>('/auth/login', {
      username,
      password,
    })

    if (response.data.access_token) {
      localStorage.setItem(AUTH_TOKEN_KEY, response.data.access_token)
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(response.data.user))
    }

    return response.data
  },

  logout(): void {
    localStorage.removeItem(AUTH_TOKEN_KEY)
    localStorage.removeItem(AUTH_USER_KEY)
  },

  getToken(): string | null {
    if (typeof window === 'undefined') return null
    return localStorage.getItem(AUTH_TOKEN_KEY)
  },

  getUser(): User | null {
    if (typeof window === 'undefined') return null
    const userStr = localStorage.getItem(AUTH_USER_KEY)
    if (!userStr) return null
    try {
      return JSON.parse(userStr) as User
    } catch {
      return null
    }
  },

  isAuthenticated(): boolean {
    return this.getToken() !== null && this.getUser() !== null
  },

  async getMe(): Promise<User> {
    const api = getApiInstance()
    const response = await api.get<User>('/users/me')
    return response.data
  },
}
