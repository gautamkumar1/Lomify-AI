'use client'

import AppShell from '@/components/layout/AppShell'
import AdminProtectedRoute from '@/components/auth/AdminProtectedRoute'

export default function AdminLayout({ children }) {
  return (
    <AppShell>
      <AdminProtectedRoute>{children}</AdminProtectedRoute>
    </AppShell>
  )
}
