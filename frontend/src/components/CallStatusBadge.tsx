'use client'

interface CallStatusBadgeProps {
  status: string
}

export function CallStatusBadge({ status }: CallStatusBadgeProps) {
  const statusConfig: Record<string, { label: string; className: string }> = {
    initiated: { label: 'Initiated', className: 'badge badge-default' },
    ringing: { label: 'Ringing', className: 'badge badge-warning' },
    connected: { label: 'Connected', className: 'badge badge-warning' },
    completed: { label: 'Completed', className: 'badge badge-success' },
    disconnected: { label: 'Disconnected', className: 'badge badge-danger' },
    failed: { label: 'Failed', className: 'badge badge-danger' },
    missed: { label: 'Missed', className: 'badge badge-default' },
  }

  const config = statusConfig[status] || { label: status, className: 'badge badge-default' }

  return <span className={config.className}>{config.label}</span>
}
