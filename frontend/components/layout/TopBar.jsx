'use client'
import { Menu, ChevronRight, ChevronLeft, Globe, ShieldCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export default function TopBar({ sidebarCollapsed, onSidebarToggle, onMobileMenuOpen }) {
  const { t } = useTranslation()

  return (
    <header className="
      flex items-center justify-between
      px-4 md:px-5 h-12
      border-b border-zinc-200/70 dark:border-zinc-800/70
      bg-white/90 dark:bg-zinc-900/90 backdrop-blur-sm
      flex-shrink-0 z-10
    ">
      <div className="flex items-center gap-2">
        {/* Mobile hamburger */}
        <button
          onClick={onMobileMenuOpen}
          aria-label="Open menu"
          className="
            md:hidden flex items-center justify-center
            w-8 h-8 rounded-lg text-zinc-500 dark:text-zinc-400
            hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800
            transition-all duration-150
          "
        >
          <Menu className="w-4 h-4" strokeWidth={1.8} />
        </button>

          <button
            onClick={onSidebarToggle}
            aria-label="Expand sidebar"
            className="
              hidden md:flex items-center justify-center
              w-7 h-7 rounded-lg text-zinc-400 dark:text-zinc-500
              hover:text-zinc-700 dark:hover:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800
              transition-all duration-150
            "
          >
         {sidebarCollapsed ? <ChevronRight className="w-3.5 h-3.5" strokeWidth={2} /> :<ChevronLeft className="w-3.5 h-3.5" strokeWidth={2} /> }   
          </button>
      </div>

      {/* Right — status badges */}
      <div className="flex items-center gap-2 md:gap-3">
        {/* Region */}
        <div className="
          hidden sm:flex items-center gap-1.5
          px-2.5 py-1 rounded-full
          bg-zinc-50 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700/80
          text-[11.5px] text-zinc-500 dark:text-zinc-400 font-medium
          select-none
        ">
          <Globe className="w-3 h-3 text-zinc-400 dark:text-zinc-500 flex-shrink-0" strokeWidth={1.8} />
          <span className="hidden lg:inline">Azure Sweden Central</span>
          <span className="lg:hidden">Sweden</span>
        </div>

        {/* RAG status */}
        <div className="
          flex items-center gap-1.5
          px-2.5 py-1 rounded-full
          bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200/80 dark:border-emerald-800/80
          text-[11.5px] text-emerald-700 dark:text-emerald-400 font-semibold
          select-none
        ">
          {/* Animated pulse dot */}
          <span className="relative flex w-2 h-2 flex-shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 dark:bg-emerald-500 opacity-60" />
            <span className="relative inline-flex rounded-full w-2 h-2 bg-emerald-500 dark:bg-emerald-400" />
          </span>
          <span className="hidden sm:inline">{t('secureRAG')}</span>
          <span className="sm:hidden">RAG</span>
        </div>
      </div>
    </header>
  )
}