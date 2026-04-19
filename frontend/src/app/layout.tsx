import type { Metadata } from 'next'
import { AuthProvider } from '@/contexts/AuthContext'
import { CallProvider } from '@/contexts/CallContext'
import RootLayoutClient from './layout-client'
import './globals.css'

export const metadata: Metadata = {
  title: 'Call Center CRM',
  description: 'Professional Call Center Management System',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <CallProvider>
            <RootLayoutClient>{children}</RootLayoutClient>
          </CallProvider>
        </AuthProvider>
      </body>
    </html>
  )
}
