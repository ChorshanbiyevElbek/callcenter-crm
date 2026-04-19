'use client'

import { useState, useEffect, useRef } from 'react'
import { Phone, PhoneOff } from 'lucide-react'
import { callsService } from '@/services/calls.service'
import { useCall } from '@/contexts/CallContext'
import toast from 'react-hot-toast'

export function CallButton() {
  const [phoneNumber, setPhoneNumber] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [callStatus, setCallStatus] = useState<string>('')
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const startTimeRef = useRef<number>(0)
  const { activeCall, setActiveCall } = useCall()

  // Real-time timer
  useEffect(() => {
    if (activeCall) {
      startTimeRef.current = Date.now()
      setCallStatus('ringing')
      setElapsed(0)

      timerRef.current = setInterval(() => {
        const secs = Math.floor((Date.now() - startTimeRef.current) / 1000)
        setElapsed(secs)
        // 3 soniyadan keyin "connected" deb belgilash (Asterisk eventlarsiz taxmin)
        if (secs >= 3 && callStatus === 'ringing') {
          setCallStatus('connected')
        }
      }, 1000)

      return () => {
        if (timerRef.current) clearInterval(timerRef.current)
      }
    } else {
      setElapsed(0)
      setCallStatus('')
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [activeCall?.id])

  const formatTime = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60)
    const secs = totalSecs % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const handleInitiateCall = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!phoneNumber.trim()) {
      toast.error('Raqam kiriting')
      return
    }

    setIsLoading(true)
    try {
      const call = await callsService.originateCall(phoneNumber.trim())
      setActiveCall(call)
      toast.success(`${phoneNumber} ga qo'ng'iroq yuborildi`)
    } catch (error: any) {
      const errorMsg = error?.response?.data?.message || 'Qo\'ng\'iroq yuborib bo\'lmadi'
      toast.error(errorMsg)
    } finally {
      setIsLoading(false)
    }
  }

  const handleEndCall = () => {
    const duration = elapsed
    setActiveCall(null)
    setPhoneNumber('')
    toast.success(`Qo'ng'iroq tugadi (${formatTime(duration)})`)
  }

  if (activeCall) {
    const statusColor = callStatus === 'connected' ? 'text-green-600' : 'text-yellow-600'
    const statusText = callStatus === 'connected' ? 'Gaplashilmoqda' : 'Jiringlayapti...'
    const pulseClass = callStatus === 'ringing' ? 'animate-pulse' : ''

    return (
      <div className="card border-2 border-green-200 bg-green-50">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Faol qo'ng'iroq
        </h3>
        <div className="space-y-4">
          <div className="text-center">
            <p className="text-sm text-gray-600 mb-1">Qo'ng'iroq:</p>
            <p className="text-3xl font-bold text-gray-900">
              {(activeCall as any).client_number}
            </p>
          </div>

          <div className="text-center">
            <p className={`text-lg font-semibold ${statusColor} ${pulseClass}`}>
              {statusText}
            </p>
          </div>

          <div className="text-center">
            <p className="text-4xl font-mono font-bold text-gray-900">
              {formatTime(elapsed)}
            </p>
          </div>

          <button
            onClick={handleEndCall}
            className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
          >
            <PhoneOff className="w-5 h-5" />
            Tugatish
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="card">
      <h3 className="text-lg font-semibold text-gray-900 mb-6">Quick Dial</h3>
      <form onSubmit={handleInitiateCall} className="space-y-4">
        <div>
          <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-2">
            Phone Number
          </label>
          <input
            id="phone"
            type="tel"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            placeholder="1002, 9999..."
            className="input-field"
            disabled={isLoading}
          />
        </div>
        <button
          type="submit"
          disabled={isLoading}
          className="w-full button-primary justify-center gap-2 py-3"
        >
          {isLoading ? (
            <>
              <div className="loading-spinner" />
              Yuborilmoqda...
            </>
          ) : (
            <>
              <Phone className="w-5 h-5" />
              Call Now
            </>
          )}
        </button>
      </form>
    </div>
  )
}
