'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Phone, History, Users, LogOut, Shield } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'

export function Sidebar() {
  const pathname = usePathname()
  const { user, logout } = useAuth()

  const navItems = [
    { href: '/dashboard', label: 'Dashboard', icon: Phone },
    { href: '/dashboard/calls', label: 'Call History', icon: History },
    { href: '/dashboard/contacts', label: 'Contacts', icon: Users },
    ...(user?.role === 'admin'
      ? [{ href: '/dashboard/admin', label: 'Admin', icon: Shield }]
      : []),
  ]

  return (
    <aside className="sidebar">
      <div className="flex flex-col h-full">
        <div className="px-6 py-8 border-b border-slate-800">
          <h1 className="text-2xl font-bold text-white">CallCRM</h1>
          <p className="text-slate-400 text-sm mt-1">Call Center Manager</p>
        </div>

        <nav className="flex-1 px-6 py-8 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.href
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  isActive
                    ? 'bg-primary-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{item.label}</span>
              </Link>
            )
          })}
        </nav>

        <div className="border-t border-slate-800 px-6 py-6">
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-red-400 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-medium">Logout</span>
          </button>
        </div>
      </div>
    </aside>
  )
}
