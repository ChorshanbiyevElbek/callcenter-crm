import axios, { AxiosInstance, AxiosError } from 'axios'

function getApiUrl(): string {
  if (typeof window !== 'undefined') {
    // Production (nginx proxy): use /api/ prefix on same origin
    // Development: direct connection to backend port
    const isHttps = window.location.protocol === 'https:'
    const isStandardPort = !window.location.port || window.location.port === '443' || window.location.port === '80'
    if (isHttps || isStandardPort) {
      // Behind nginx proxy - use /api/ prefix
      return `${window.location.protocol}//${window.location.host}/api`
    }
    // Direct development access
    return `http://${window.location.hostname}:4080`
  }
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4080'
}

let api: AxiosInstance | null = null

function createApiInstance(): AxiosInstance {
  const instance = axios.create({
    baseURL: getApiUrl(),
    headers: {
      'Content-Type': 'application/json',
    },
  })

  instance.interceptors.request.use(
    (config) => {
      // Runtime da URL yangilash (hostname o'zgarishi mumkin)
      config.baseURL = getApiUrl()
      const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
      }
      return config
    },
    (error) => Promise.reject(error)
  )

  instance.interceptors.response.use(
    (response) => response,
    (error: AxiosError) => {
      if (error.response?.status === 401) {
        if (typeof window !== 'undefined') {
          localStorage.removeItem('auth_token')
          localStorage.removeItem('auth_user')
          window.location.href = '/login'
        }
      }
      return Promise.reject(error)
    }
  )

  return instance
}

export function getApiInstance(): AxiosInstance {
  if (!api) {
    api = createApiInstance()
  }
  return api
}

export default getApiInstance()
