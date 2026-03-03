'use client'
// components/layout/TopBar.jsx

import { useI18n } from '@/lib/i18n'

export default function TopBar({ sidebarCollapsed, onSidebarToggle, onMobileMenuOpen }) {
  const { t } = useI18n()
  return (
    <div className="flex items-center justify-between px-4 md:px-5 py-3 border-b border-gray-100 bg-white flex-shrink-0">
      <div className="flex items-center gap-3">
        {/* Mobile hamburger */}
        <button
          onClick={onMobileMenuOpen}
          className="md:hidden text-gray-500 hover:text-gray-800 transition-colors p-1 -ml-1"
          aria-label="Open menu"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
        </button>

        {/* Desktop expand when collapsed */}
        {sidebarCollapsed && (
          <button
            onClick={onSidebarToggle}
            className="hidden md:flex text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M6 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        )}
      </div>

      <div className="flex items-center gap-3 md:gap-4">
        {/* Region */}
        <div className="hidden sm:flex items-center gap-1.5 text-xs md:text-sm text-gray-500">
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
            <circle cx="6.5" cy="6.5" r="5.5" stroke="#9CA3AF" strokeWidth="1.1"/>
            <path d="M6.5 1c-1.8 1.8-1.8 7.4 0 11M6.5 1c1.8 1.8 1.8 7.4 0 11M1 6.5h11" stroke="#9CA3AF" strokeWidth="1"/>
          </svg>
          <span className="hidden lg:inline">Azure Sweden Central</span>
          <span className="lg:hidden">Sweden</span>
        </div>

        {/* RAG status */}
        <div className="flex items-center gap-1.5 text-xs md:text-sm text-green-600 font-medium">
          <span className="w-2 h-2 rounded-full bg-green-500 flex-shrink-0" />
          <span className="hidden sm:inline">{t.secureRAG}</span>
          <span className="sm:hidden">RAG</span>
        </div>
      </div>
    </div>
  )
}
