'use client'

import { useAuth } from '@/contexts/AuthContext'
import { useCall } from '@/contexts/CallContext'


export function TopBar() {
  const { user } = useAuth()
  const { activeCall } = useCall()

  return (
    <div className="border-b border-gray-200 bg-white">
      <div className="flex items-center justify-between px-8 py-4">
        <div className="flex items-center gap-8">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">{user?.full_name || 'User'}</h2>
            <p className="text-sm text-gray-500">Ext: {user?.sip_extension || 'N/A'}</p>
          </div>

          {activeCall && (
            <div className="active-call-indicator">
              <div className="active-call-indicator-dot"></div>
              <div className="text-sm">
                <p className="font-medium text-green-900">Active Call</p>
                <p className="text-xs text-green-700">{activeCall.client_number}</p>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-sm font-medium text-gray-900">{user?.role || 'Operator'}</p>
            <p className="text-xs text-gray-500">{user?.email || 'no-email@example.com'}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
