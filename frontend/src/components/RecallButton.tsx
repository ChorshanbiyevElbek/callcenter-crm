'use client'

import { useState } from 'react'
import { PhoneOutgoing } from 'lucide-react'
import { callsService } from '@/services/calls.service'
import { useCall } from '@/contexts/CallContext'
import toast from 'react-hot-toast'

interface RecallButtonProps {
  callId: string
  clientNumber: string
}

export function RecallButton({ callId, clientNumber }: RecallButtonProps) {
  const [isLoading, setIsLoading] = useState(false)
  const { setActiveCall } = useCall()

  const handleRecall = async () => {
    setIsLoading(true)
    try {
      const call = await callsService.recallCall(callId)
      setActiveCall(call)
      toast.success(`Recalling ${clientNumber}`)
    } catch (error: any) {
      const errorMsg = error?.response?.data?.message || 'Failed to recall'
      toast.error(errorMsg)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <button
      onClick={handleRecall}
      disabled={isLoading}
      className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-primary-600 hover:bg-primary-50 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      title={`Recall ${clientNumber}`}
    >
      {isLoading ? (
        <div className="loading-spinner" />
      ) : (
        <PhoneOutgoing className="w-4 h-4" />
      )}
      Recall
    </button>
  )
}
