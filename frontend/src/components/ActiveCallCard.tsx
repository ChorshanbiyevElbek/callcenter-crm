'use client'

import { useEffect, useState } from 'react'
import { Call } from '@/types'
import { PhoneOff } from 'lucide-react'
import { useCall } from '@/contexts/CallContext'

interface ActiveCallCardProps {
  call: Call
}

export function ActiveCallCard({ call }: ActiveCallCardProps) {
  const [elapsed, setElapsed] = useState(0)
  const { setActiveCall } = useCall()

  useEffect(() => {
    if (call.status === 'connected') {
      const interval = setInterval(() => {
        setElapsed((prev) => prev + 1)
      }, 1000)
      return () => clearInterval(interval)
    }
  }, [call.status])

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs
        .toString()
        .padStart(2, '0')}`
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`
  }

  const handleEndCall = () => {
    setActiveCall(null)
  }

  const statusColors = {
    ringing: 'bg-yellow-50 border-yellow-200',
    connected: 'bg-green-50 border-green-200',
    completed: 'bg-blue-50 border-blue-200',
    failed: 'bg-red-50 border-red-200',
    missed: 'bg-gray-50 border-gray-200',
  }

  const statusTextColors = {
    ringing: 'text-yellow-900',
    connected: 'text-green-900',
    completed: 'text-blue-900',
    failed: 'text-red-900',
    missed: 'text-gray-900',
  }

  return (
    <div className={`card border-l-4 ${statusColors[call.status]}`}>
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Active Call</h3>
        <div className="flex items-center gap-2">
          <div className="h-3 w-3 rounded-full bg-green-500 animate-pulse-custom"></div>
          <span className={`text-sm font-medium ${statusTextColors[call.status]}`}>
            {call.status.charAt(0).toUpperCase() + call.status.slice(1)}
          </span>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <p className="text-sm text-gray-600 mb-1">Phone Number</p>
          <p className="text-2xl font-bold text-gray-900 font-mono">
            {call.client_number}
          </p>
        </div>

        {call.contact && (
          <div>
            <p className="text-sm text-gray-600 mb-1">Contact</p>
            <p className="text-lg font-medium text-gray-900">
              {call.contact.name}
            </p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-gray-600 mb-1">Duration</p>
            <p className="text-xl font-bold text-gray-900">
              {formatTime(call.duration_seconds + elapsed)}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600 mb-1">Recall Count</p>
            <p className="text-xl font-bold text-gray-900">{call.recall_count}</p>
          </div>
        </div>

        {call.status === 'connected' && (
          <button
            onClick={handleEndCall}
            className="w-full button-danger justify-center gap-2 py-3 mt-4"
          >
            <PhoneOff className="w-5 h-5" />
            End Call
          </button>
        )}
      </div>
    </div>
  )
}
