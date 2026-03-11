'use client'
// components/layout/AppShell.jsx

import { useState } from 'react'
import Sidebar from './Sidebar'
import TopBar from './TopBar'
import ProtectedRoute from '../auth/ProtectedRoute'

export default function AppShell({ children }) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="flex h-screen bg-zinc-50 dark:bg-[#22222A] overflow-hidden">
      <Sidebar
        collapsed={collapsed}
        onToggle={() => setCollapsed(c => !c)}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />

      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <TopBar
          sidebarCollapsed={collapsed}
          onSidebarToggle={() => setCollapsed(!collapsed)}
          onMobileMenuOpen={() => setMobileOpen(true)}
        />

        <main className="flex-1 overflow-auto scroll-smooth">
          {/* <ProtectedRoute> */}
          {children}
          {/* </ProtectedRoute> */}
        </main>
      </div>
    </div>
  )
}