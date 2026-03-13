'use client'
// components/layout/AppShell.jsx

import { useState } from 'react'
import Sidebar from './Sidebar'
import ProtectedRoute from '../auth/ProtectedRoute'
import { Menu } from 'lucide-react'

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
        <header className="flex items-center h-12 px-3 border-b border-zinc-200/60 dark:border-zinc-800/60 md:hidden shrink-0 bg-[#F5F5F3] dark:bg-[#1A1A20]">
          <button
            onClick={() => setMobileOpen(true)}
            className="p-1.5 rounded-xl text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all duration-150"
            aria-label="Open menu"
          >
            <Menu className="w-[17px] h-[17px]" strokeWidth={1.8} />
          </button>
        </header>
        <main className="flex-1 overflow-auto scroll-smooth">
          <ProtectedRoute>
            {children}
          </ProtectedRoute>
        </main>
      </div>
    </div>
  )
}