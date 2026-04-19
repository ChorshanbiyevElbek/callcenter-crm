'use client'

import { useEffect, useState } from 'react'
import { CallStats } from '@/types'
import { callsService } from '@/services/calls.service'
import { useCall } from '@/contexts/CallContext'
import { StatsCard } from '@/components/StatsCard'
import { CallButton } from '@/components/CallButton'
import { ActiveCallCard } from '@/components/ActiveCallCard'
import { Call } from '@/types'
import {
  Phone,
  PhoneIncoming,
  PhoneMissed,
  AlertCircle,
  Clock,
} from 'lucide-react'
import toast from 'react-hot-toast'

export default function DashboardPage() {
  const [stats, setStats] = useState<CallStats | null>(null)
  const [recentCalls, setRecentCalls] = useState<Call[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const { activeCall } = useCall()

  useEffect(() => {
    fetchDashboardData()
    const interval = setInterval(fetchDashboardData, 30000)
    return () => clearInterval(interval)
  }, [])

  const fetchDashboardData = async () => {
    try {
      const [statsData, callsData] = await Promise.all([
        callsService.getCallStats(),
        callsService.getCalls({ limit: 5 }),
      ])
      setStats(statsData)
      setRecentCalls(callsData.data)
    } catch (error: any) {
      toast.error('Failed to load dashboard data')
    } finally {
      setIsLoading(false)
    }
  }

  const avgDurationMinutes = stats ? Math.floor(stats.avgDuration / 60) : 0

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Dashboard</h1>
        <p className="text-gray-600">Welcome back! Here is your performance overview.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatsCard
          icon={Phone}
          label="Total Calls"
          value={stats?.totalCalls || 0}
          color="blue"
        />
        <StatsCard
          icon={PhoneIncoming}
          label="Answered"
          value={stats?.answeredCalls || 0}
          color="green"
        />
        <StatsCard
          icon={PhoneMissed}
          label="Missed"
          value={stats?.missedCalls || 0}
          color="yellow"
        />
        <StatsCard
          icon={AlertCircle}
          label="Failed"
          value={stats?.failedCalls || 0}
          color="red"
        />
        <StatsCard
          icon={Clock}
          label="Avg Duration"
          value={`${avgDurationMinutes}m`}
          color="blue"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1">
          <CallButton />
        </div>

        <div className="lg:col-span-2 space-y-8">
          {activeCall && <ActiveCallCard call={activeCall} />}

          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">Recent Calls</h3>
            {isLoading ? (
              <div className="text-center py-12">
                <div className="loading-spinner mx-auto mb-4"></div>
                <p className="text-gray-600">Loading calls...</p>
              </div>
            ) : recentCalls.length === 0 ? (
              <div className="text-center py-12">
                <Phone className="w-12 h-12 mx-auto text-gray-300 mb-4" />
                <p className="text-gray-600">No calls yet</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentCalls.map((call) => (
                  <div
                    key={call.id}
                    className="flex items-center justify-between p-4 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">
                        {call.client_number}
                      </p>
                      <p className="text-sm text-gray-500">
                        {new Date((call as any).created_at || (call as any).initiated_at || Date.now()).toLocaleString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-gray-900">
                        {Math.floor((call.duration_seconds || 0) / 60)}m{' '}
                        {(call.duration_seconds || 0) % 60}s
                      </p>
                      <span
                        className={`inline-block text-xs font-medium px-2 py-1 rounded mt-1 ${
                          call.status === 'completed'
                            ? 'bg-green-100 text-green-800'
                            : call.status === 'failed'
                            ? 'bg-red-100 text-red-800'
                            : call.status === 'missed'
                            ? 'bg-gray-100 text-gray-800'
                            : 'bg-yellow-100 text-yellow-800'
                        }`}
                      >
                        {call.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
