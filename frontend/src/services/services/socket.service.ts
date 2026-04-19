import { io, Socket } from 'socket.io-client'
import { CallStatusEvent } from '@/types'

let socket: Socket | null = null

function getWsUrl(): string {
  if (typeof window !== 'undefined') {
    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    return `${wsProtocol}//${window.location.host}`
  }
  return process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:4001'
}

export const socketService = {
  connect(token: string): Socket {
    if (socket?.connected) {
      return socket
    }

    socket = io(getWsUrl(), {
      auth: {
        token,
      },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
    })

    socket.on('connect', () => {
      console.log('WebSocket connected')
    })

    socket.on('disconnect', () => {
      console.log('WebSocket disconnected')
    })

    socket.on('connect_error', (error) => {
      console.error('WebSocket connection error:', error)
    })

    return socket
  },

  disconnect(): void {
    if (socket) {
      socket.disconnect()
      socket = null
    }
  },

  getSocket(): Socket | null {
    return socket
  },

  onCallStatus(callback: (event: CallStatusEvent) => void): void {
    if (socket) {
      socket.on('callStatus', callback)
    }
  },

  offCallStatus(callback?: (event: CallStatusEvent) => void): void {
    if (socket) {
      if (callback) {
        socket.off('callStatus', callback)
      } else {
        socket.off('callStatus')
      }
    }
  },

  onReconnect(callback: () => void): void {
    if (socket) {
      socket.on('reconnect', callback)
    }
  },
}
