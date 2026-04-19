import { getApiInstance } from './api'
import { Call, CallStats, PaginatedResponse, CallFilter } from '@/types'

function getUserRole(): string {
  if (typeof window === 'undefined') return 'operator'
  try {
    const raw = localStorage.getItem('auth_user')
    if (raw) return JSON.parse(raw).role || 'operator'
  } catch {}
  return 'operator'
}

function isAdmin(): boolean {
  const role = getUserRole()
  return role === 'admin' || role === 'supervisor'
}

export const callsService = {
  async originateCall(clientNumber: string): Promise<Call> {
    const api = getApiInstance()
    const response = await api.post<Call>('/calls/originate', {
      client_number: clientNumber,
    })
    return response.data
  },

  async recallCall(callId: string): Promise<Call> {
    const api = getApiInstance()
    const response = await api.post<Call>(`/calls/${callId}/recall`)
    return response.data
  },

  async getCalls(filter?: CallFilter): Promise<PaginatedResponse<Call>> {
    const api = getApiInstance()
    const page = filter?.page || 1
    const limit = filter?.limit || 20
    const params: Record<string, any> = {
      skip: (page - 1) * limit,
      take: limit,
    }
    if (filter?.status) params.status = filter.status
    if (filter?.searchNumber) params.search = filter.searchNumber

    // Admin barcha calllarni ko'radi, operator faqat o'zinikini
    const endpoint = isAdmin() ? '/calls/all' : '/calls'
    const response = await api.get<any>(endpoint, { params })
    const raw = response.data
    return {
      data: raw.data || [],
      total: raw.total || 0,
      page,
      limit,
    }
  },

  async getCallStats(): Promise<CallStats> {
    const api = getApiInstance()
    // Admin umumiy stats, operator o'ziniki
    const endpoint = isAdmin() ? '/calls/stats/all' : '/calls/stats'
    const response = await api.get<any>(endpoint)
    const raw = response.data
    return {
      totalCalls: raw.total_calls || 0,
      answeredCalls: raw.completed_calls || raw.total_completed_calls || 0,
      missedCalls: raw.total_failed_calls || raw.failed_calls || 0,
      failedCalls: raw.total_failed_calls || raw.failed_calls || 0,
      avgDuration: raw.average_duration_seconds || raw.average_call_duration || 0,
      totalDuration: raw.total_duration_seconds || 0,
    }
  },

  async deleteCall(callId: string): Promise<void> {
    const api = getApiInstance()
    await api.delete(`/calls/${callId}`)
  },

  async getCallById(callId: string): Promise<Call> {
    const api = getApiInstance()
    const response = await api.get<Call>(`/calls/${callId}`)
    return response.data
  },

  async updateCallNotes(callId: string, notes: string): Promise<Call> {
    const api = getApiInstance()
    const response = await api.patch<Call>(`/calls/${callId}/notes`, { notes })
    return response.data
  },

  getRecordingStreamUrl(callId: string): string {
    const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null
    const apiUrl = typeof window !== 'undefined'
      ? `http://${window.location.hostname}:3001`
      : 'http://localhost:3001'
    return `${apiUrl}/recordings/${callId}/stream${token ? `?token=${token}` : ''}`
  },
}
