'use client'

import { useEffect, useState } from 'react'
import { Call, CallFilter, User } from '@/types'
import { callsService } from '@/services/calls.service'
import { adminService } from '@/services/admin.service'
import { CallTable } from '@/components/CallTable'
import { useAuth } from '@/contexts/AuthContext'
import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import toast from 'react-hot-toast'

export default function CallsPage() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'

  const [calls, setCalls] = useState<Call[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [statusFilter, setStatusFilter] = useState<Call['status'] | 'all'>('all')
  const [searchNumber, setSearchNumber] = useState('')
  const [operatorFilter, setOperatorFilter] = useState<string>('all')
  const [operators, setOperators] = useState<User[]>([])

  const pageSize = 20

  useEffect(() => {
    if (isAdmin) {
      adminService
        .getUsers()
        .then((users) => setOperators(Array.isArray(users) ? users : []))
        .catch(() => {})
    }
  }, [isAdmin])

  useEffect(() => {
    fetchCalls()
  }, [currentPage, statusFilter, searchNumber, operatorFilter])

  const fetchCalls = async () => {
    setIsLoading(true)
    try {
      const filter: CallFilter = {
        page: currentPage,
        limit: pageSize,
        searchNumber: searchNumber || undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
      }

      const result = await callsService.getCalls(filter)
      let data = result.data

      // Client-side operator filtering if admin selected a specific operator
      if (isAdmin && operatorFilter !== 'all') {
        data = data.filter((call: any) => call.operator_id === operatorFilter)
      }

      setCalls(data)
      setTotalPages(Math.ceil(result.total / pageSize))
    } catch (error: any) {
      toast.error('Failed to load calls')
      setCalls([])
    } finally {
      setIsLoading(false)
    }
  }

  const handleResetFilters = () => {
    setStatusFilter('all')
    setSearchNumber('')
    setOperatorFilter('all')
    setCurrentPage(1)
  }

  const statuses: Array<Call['status'] | 'all'> = [
    'all',
    'completed',
    'failed',
    'missed',
    'ringing',
    'connected',
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Call History</h1>
        <p className="text-gray-600">View and manage all your calls</p>
      </div>

      <div className="card">
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Search by Phone Number
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  value={searchNumber}
                  onChange={(e) => {
                    setSearchNumber(e.target.value)
                    setCurrentPage(1)
                  }}
                  placeholder="Enter phone number..."
                  className="input-field pl-10"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as typeof statusFilter)
                  setCurrentPage(1)
                }}
                className="input-field"
              >
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {status === 'all'
                      ? 'All Statuses'
                      : status.charAt(0).toUpperCase() + status.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            {isAdmin && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Operator
                </label>
                <select
                  value={operatorFilter}
                  onChange={(e) => {
                    setOperatorFilter(e.target.value)
                    setCurrentPage(1)
                  }}
                  className="input-field"
                >
                  <option value="all">All Operators</option>
                  {operators.map((op) => (
                    <option key={op.id} value={op.id}>
                      {op.full_name || op.username}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex items-end">
              <button
                onClick={handleResetFilters}
                className="button-secondary justify-center w-full"
              >
                Reset Filters
              </button>
            </div>
          </div>
        </div>
      </div>

      <CallTable calls={calls} isLoading={isLoading} onCallDeleted={fetchCalls} />

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-600">
            Page {currentPage} of {totalPages}
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="button-secondary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() =>
                setCurrentPage((p) => Math.min(totalPages, p + 1))
              }
              disabled={currentPage === totalPages}
              className="button-secondary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
