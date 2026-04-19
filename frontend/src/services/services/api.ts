import axios, { AxiosInstance, AxiosError } from 'axios'

function getApiUrl(): string {
  if (typeof window !== 'undefined') {
    // Nginx proxy: API endpointlar shu host da (nginx route qiladi)
    // /auth/, /calls, /users, /recordings/, /health — barchasi nginx orqali
    return `${window.location.protocol}//${window.location.host}`
  }
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4001'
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
