'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'
import { User, LoginResponse } from '@/types'
import { authService } from '@/services/auth.service'
import { socketService } from '@/services/socket.service'

interface AuthContextType {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (username: string, password: string) => Promise<LoginResponse>
  logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const savedUser = authService.getUser()
    const token = authService.getToken()

    if (savedUser && token) {
      setUser(savedUser)
      socketService.connect(token)
    }

    setIsLoading(false)
  }, [])

  const login = async (username: string, password: string): Promise<LoginResponse> => {
    setIsLoading(true)
    try {
      const response = await authService.login(username, password)
      setUser(response.user)
      socketService.connect(response.access_token)
      return response
    } finally {
      setIsLoading(false)
    }
  }

  const logout = () => {
    authService.logout()
    socketService.disconnect()
    setUser(null)
  }

  const value: AuthContextType = {
    user,
    isAuthenticated: user !== null,
    isLoading,
    login,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
