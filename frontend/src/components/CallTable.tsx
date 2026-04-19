'use client'

import React, { useState } from 'react'
import { Call } from '@/types'
import { format } from 'date-fns'
import { CallStatusBadge } from './CallStatusBadge'
import { RecallButton } from './RecallButton'
import { AudioPlayer } from './AudioPlayer'
import { ChevronDown, ChevronUp, Trash2 } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { callsService } from '@/services/calls.service'
import toast from 'react-hot-toast'

interface CallTableProps {
  calls: Call[]
  isLoading?: boolean
  onCallDeleted?: () => void
}

export function CallTable({ calls, isLoading = false, onCallDeleted }: CallTableProps) {
  const [expandedCallId, setExpandedCallId] = useState<string | null>(null)
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'

  const formatDuration = (seconds: number | null | undefined) => {
    if (!seconds) return '0m 0s'
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}m ${secs}s`
  }

  const formatDate = (dateStr: string | null | undefined) => {
    if (!dateStr) return '-'
    try {
      return format(new Date(dateStr), 'MMM d, yyyy HH:mm')
    } catch {
      return '-'
    }
  }

  const handleDeleteCall = async (callId: string) => {
    if (!confirm('Are you sure you want to delete this call?')) return
    try {
      await callsService.deleteCall(callId)
      toast.success('Call deleted')
      onCallDeleted?.()
    } catch {
      toast.error('Failed to delete call')
    }
  }

  if (isLoading) {
    return (
      <div className="card text-center py-12">
        <div className="loading-spinner mx-auto mb-4"></div>
        <p className="text-gray-600">Loading calls...</p>
      </div>
    )
  }

  if (calls.length === 0) {
    return (
      <div className="card text-center py-12">
        <p className="text-gray-600">No calls found</p>
      </div>
    )
  }

  const colSpanCount = isAdmin ? 9 : 7

  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                Expand
              </th>
              {isAdmin && (
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                  Operator
                </th>
              )}
              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                Client Number
              </th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                Time
              </th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                Duration
              </th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                Status
              </th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                Recording
              </th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {calls.map((call: any) => (
              <React.Fragment key={call.id}>
                <tr className="table-row border-b border-gray-100 hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <button
                      onClick={() =>
                        setExpandedCallId(
                          expandedCallId === call.id ? null : call.id
                        )
                      }
                      className="text-gray-600 hover:text-gray-900"
                    >
                      {expandedCallId === call.id ? (
                        <ChevronUp className="w-5 h-5" />
                      ) : (
                        <ChevronDown className="w-5 h-5" />
                      )}
                    </button>
                  </td>
                  {isAdmin && (
                    <td className="px-6 py-4 text-sm text-gray-700">
                      {call.operator?.full_name || call.operator?.username || '-'}
                    </td>
                  )}
                  <td className="px-6 py-4 font-medium text-gray-900">
                    {call.client_number}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {formatDate(call.created_at || call.initiated_at)}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {formatDuration(call.duration_seconds)}
                  </td>
                  <td className="px-6 py-4">
                    <CallStatusBadge status={call.status} />
                  </td>
                  <td className="px-6 py-4">
                    {call.recording_filename ? (
                      <span className="text-green-600 text-sm font-medium">Has recording</span>
                    ) : (
                      <span className="text-gray-400 text-sm">-</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <RecallButton callId={call.id} clientNumber={call.client_number} />
                      {isAdmin && (
                        <button
                          onClick={() => handleDeleteCall(call.id)}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete call"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>

                {expandedCallId === call.id && (
                  <tr className="border-t-2 border-gray-100 bg-gray-50">
                    <td colSpan={colSpanCount} className="px-6 py-6">
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div>
                            <p className="text-sm font-medium text-gray-600">Direction</p>
                            <p className="text-gray-900">{call.direction || '-'}</p>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-600">Operator</p>
                            <p className="text-gray-900">{call.operator?.full_name || call.operator?.username || '-'}</p>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-600">Recall Count</p>
                            <p className="text-gray-900">{call.recall_count || 0}</p>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-600">Started</p>
                            <p className="text-gray-900">{formatDate(call.started_at)}</p>
                          </div>
                        </div>

                        {call.ended_at && (
                          <div>
                            <p className="text-sm font-medium text-gray-600">Ended At</p>
                            <p className="text-gray-900">{formatDate(call.ended_at)}</p>
                          </div>
                        )}

                        {call.notes && (
                          <div>
                            <p className="text-sm font-medium text-gray-600 mb-2">Notes</p>
                            <p className="text-gray-900">{call.notes}</p>
                          </div>
                        )}

                        {call.recording_filename && (
                          <div>
                            <p className="text-sm font-medium text-gray-600 mb-2">Recording</p>
                            <AudioPlayer callId={call.id} filename={call.recording_filename} />
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
