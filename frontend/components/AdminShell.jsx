'use client'

import { useTranslation } from 'react-i18next'
import { useRouter } from 'next/navigation'
import AdminProtectedRoute from './auth/AdminProtectedRoute'

export default function AdminShell({ title, subtitle, badge, actions, children }) {
  const { t } = useTranslation()
  const router = useRouter()

  return (
    <AdminProtectedRoute>
    <div className="flex flex-col flex-1 min-w-0 overflow-hidden h-full">
      <div className="flex items-center justify-between px-5 md:px-7 py-3.5 border-b border-gray-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex-shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-100 transition-colors"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M9 11L5 7l4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            {t('back') || 'Back'}
          </button>
          {badge && (
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-2.5 py-1 rounded-full">
              {badge}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {actions}
          <div className="flex items-center gap-1.5 text-xs text-gray-400 dark:text-zinc-500">
            <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
              <circle cx="6.5" cy="6.5" r="5.5" stroke="currentColor" strokeWidth="1.1"/>
              <path d="M6.5 1c-1.8 1.8-1.8 7.4 0 11M6.5 1c1.8 1.8 1.8 7.4 0 11M1 6.5h11" stroke="currentColor" strokeWidth="1"/>
            </svg>
            <span className="hidden sm:inline">Azure Sweden Central</span>
          </div>
        </div>
      </div>
      <main className="flex-1 overflow-y-auto px-5 md:px-8 py-6 md:py-8">
        <div className="max-w-6xl mx-auto">
          {(title || subtitle) && (
            <div className="mb-7">
              {title && <h1 className="text-xl md:text-2xl font-semibold text-gray-900 dark:text-zinc-100">{title}</h1>}
              {subtitle && <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">{subtitle}</p>}
            </div>
          )}
          {children}
        </div>
      </main>
    </div>
    </AdminProtectedRoute>
  )
}