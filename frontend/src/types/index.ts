export interface User {
  id: string
  username: string
  full_name: string
  email: string
  role: string
  sip_extension: string
  is_active?: boolean
  created_at?: string
}

export interface CreateUserData {
  username: string
  password: string
  full_name: string
  email: string
  role: string
  sip_extension: string
}

export interface UpdateUserData {
  username?: string
  full_name?: string
  email?: string
  role?: string
  sip_extension?: string
}

export interface Call {
  id: string
  operator_id: string
  client_number: string
  status: 'ringing' | 'connected' | 'completed' | 'failed' | 'missed'
  initiated_at: string
  answered_at?: string
  ended_at?: string
  duration_seconds: number
  has_recording: boolean
  recording_filename?: string
  recall_count: number
  parent_call_id?: string
  notes?: string
  contact?: {
    id: string
    name: string
    email?: string
  }
}

export interface CallStats {
  totalCalls: number
  answeredCalls: number
  missedCalls: number
  failedCalls: number
  avgDuration: number
  totalDuration: number
}

export interface LoginResponse {
  access_token: string
  user: User
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  limit: number
}

export interface CallFilter {
  status?: Call['status']
  startDate?: Date
  endDate?: Date
  searchNumber?: string
  page?: number
  limit?: number
}

export interface CallStatusEvent {
  callId: string
  status: Call['status']
  duration_seconds?: number
  details?: Record<string, any>
}
