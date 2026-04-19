'use client'

import { Inbox } from 'lucide-react'

export default function ContactsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Contacts</h1>
        <p className="text-gray-600">Manage your contacts and call history</p>
      </div>

      <div className="card">
        <div className="flex flex-col items-center justify-center py-16">
          <Inbox className="w-16 h-16 text-gray-300 mb-4" />
          <p className="text-lg font-medium text-gray-900 mb-2">
            Contacts Management
          </p>
          <p className="text-gray-600 text-center max-w-md">
            The contacts management feature is coming soon. You can manage your
            contacts directly from the call history page.
          </p>
        </div>
      </div>
    </div>
  )
}
