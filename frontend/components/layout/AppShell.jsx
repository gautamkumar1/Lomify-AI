'use client'

import { useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import Sidebar from './Sidebar'
import ProtectedRoute from '../auth/ProtectedRoute'
import { Menu } from 'lucide-react'

const SIDEBAR_KEY = 'sidebar-collapsed'

function readCollapsed() {
  if (typeof window === 'undefined') return false
  try { return localStorage.getItem(SIDEBAR_KEY) === 'true' } catch { return false }
}

export default function AppShell({ children }) {
  const [collapsed, setCollapsed] = useState(readCollapsed)
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleToggle = useCallback(() => {
    setCollapsed(c => {
      const next = !c
      try { localStorage.setItem(SIDEBAR_KEY, String(next)) } catch {}
      return next
    })
  }, [])

  const handleMobileClose = useCallback(() => setMobileOpen(false), [])

  return (
    <div className="flex h-screen bg-white dark:bg-[#1C1C22] overflow-hidden">
      <Sidebar
        collapsed={collapsed}
        onToggle={handleToggle}
        mobileOpen={mobileOpen}
        onMobileClose={handleMobileClose}
      />

      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        {/* Mobile topbar */}
        <header className="flex items-center h-12 px-3 border-b border-zinc-200/60 dark:border-zinc-800/50 md:hidden shrink-0 bg-[#F7F7F5] dark:bg-[#18181C]">
          <button
            onClick={() => setMobileOpen(true)}
            className="p-1.5 rounded-xl text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all duration-200"
            aria-label="Open menu"
          >
            <Menu className="w-[17px] h-[17px]" strokeWidth={1.8} />
          </button>
        </header>

        <main className="flex flex-1 flex-col min-h-0 overflow-hidden">
          <ProtectedRoute>
            <div className="flex flex-1 flex-col min-h-0 h-full">
              {children}
            </div>
          </ProtectedRoute>
        </main>
      </div>
    </div>
  )
}
