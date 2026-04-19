'use client'

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { Call, CallStatusEvent } from '@/types'
import { socketService } from '@/services/socket.service'

interface CallContextType {
  activeCall: Call | null
  callHistory: Call[]
  setActiveCall: (call: Call | null) => void
  updateCallHistory: (calls: Call[]) => void
}

const CallContext = createContext<CallContextType | undefined>(undefined)

export function CallProvider({ children }: { children: React.ReactNode }) {
  const [activeCall, setActiveCall] = useState<Call | null>(null)
  const [callHistory, setCallHistory] = useState<Call[]>([])

  const handleCallStatus = useCallback((event: CallStatusEvent) => {
    if (!event.callId) return

    setActiveCall((prev) => {
      if (!prev || prev.id !== event.callId) return prev

      return {
        ...prev,
        status: event.status,
        duration_seconds: event.duration_seconds || prev.duration_seconds,
      }
    })
  }, [])

  useEffect(() => {
    const socket = socketService.getSocket()
    if (socket) {
      socketService.onCallStatus(handleCallStatus)

      return () => {
        socketService.offCallStatus(handleCallStatus)
      }
    }
  }, [handleCallStatus])

  const value: CallContextType = {
    activeCall,
    callHistory,
    setActiveCall,
    updateCallHistory: setCallHistory,
  }

  return <CallContext.Provider value={value}>{children}</CallContext.Provider>
}

export function useCall() {
  const context = useContext(CallContext)
  if (context === undefined) {
    throw new Error('useCall must be used within a CallProvider')
  }
  return context
}
