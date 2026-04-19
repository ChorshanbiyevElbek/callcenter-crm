import { getApiInstance } from './api'
import { User, CreateUserData, UpdateUserData } from '@/types'

export const adminService = {
  async getUsers(): Promise<User[]> {
    const api = getApiInstance()
    const response = await api.get<any>('/users')
    return Array.isArray(response.data) ? response.data : (response.data?.data || [])
  },

  async createUser(data: CreateUserData & { sip_password?: string }): Promise<User> {
    const api = getApiInstance()
    const response = await api.post<User>('/users', data)
    return response.data
  },

  async updateUser(id: string, data: UpdateUserData): Promise<User> {
    const api = getApiInstance()
    const response = await api.patch<User>(`/users/${id}`, data)
    return response.data
  },

  async changePassword(id: string, password: string): Promise<void> {
    const api = getApiInstance()
    await api.patch(`/users/${id}/password`, { password })
  },

  async deleteUser(id: string): Promise<void> {
    const api = getApiInstance()
    await api.delete(`/users/${id}`)
  },

  async toggleUserActive(id: string): Promise<User> {
    const api = getApiInstance()
    const response = await api.patch<User>(`/users/${id}/toggle-active`)
    return response.data
  },

  async clearOldCalls(days?: number): Promise<{ deleted: number }> {
    const api = getApiInstance()
    const response = await api.delete<{ deleted: number }>('/calls/clear-history', {
      data: { older_than_days: days || 0 },
    })
    return response.data
  },
}
