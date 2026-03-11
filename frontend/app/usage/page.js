'use client'

import AppShell from '@/components/layout/AppShell'
import { useTranslation } from 'react-i18next'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
import { BarChart3, Sparkles, Bell } from 'lucide-react'

export default function UsagePage() {
  const { t } = useTranslation()

  return (
      <AppShell>
        <div className="max-w-4xl mx-auto px-4 md:px-8 py-6 md:py-8 h-full flex items-center justify-center">
          <div className="flex flex-col items-center text-center max-w-sm">

            {/* Icon */}
            <div className="relative mb-6">
              <div className="w-16 h-16 rounded-2xl bg-zinc-100 flex items-center justify-center">
                <BarChart3 className="w-7 h-7 text-zinc-400" strokeWidth={1.5} />
              </div>
              <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-zinc-900 flex items-center justify-center">
                <Sparkles className="w-2.5 h-2.5 text-white" strokeWidth={2} />
              </div>
            </div>

            {/* Badge */}
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-100 text-zinc-500 text-[11px] font-semibold uppercase tracking-wider mb-4">
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
              Coming soon
            </span>

            {/* Heading */}
            <h1 className="text-[22px] font-bold text-zinc-900 tracking-tight mb-2">
              Usage & Analytics
            </h1>
            <p className="text-[13px] text-zinc-400 leading-relaxed mb-8">
              Token consumption, document embeddings, active sessions, and cost breakdowns — all in one place. We&apos;re putting the finishing touches on it.
            </p>

            {/* Skeleton preview */}
            <div className="w-full space-y-3 mb-8 opacity-40 pointer-events-none select-none">
              {/* Stat cards */}
              <div className="grid grid-cols-3 gap-2">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="bg-zinc-100 rounded-xl p-3 space-y-2">
                    <div className="h-2 w-12 bg-zinc-300 rounded-full" />
                    <div className="h-5 w-8 bg-zinc-300 rounded-full" />
                    <div className="h-1.5 w-14 bg-zinc-200 rounded-full" />
                  </div>
                ))}
              </div>
              {/* Bar chart skeleton */}
              <div className="bg-zinc-100 rounded-xl p-3">
                <div className="h-2 w-20 bg-zinc-300 rounded-full mb-3" />
                <div className="flex items-end gap-1.5 h-12">
                  {[40, 65, 30, 80, 55, 70, 45].map((h, i) => (
                    <div
                      key={i}
                      className="flex-1 bg-zinc-300 rounded-t-sm"
                      style={{ height: `${h}%` }}
                    />
                  ))}
                </div>
              </div>
              {/* Progress bar */}
              <div className="bg-zinc-100 rounded-xl p-3 space-y-2">
                <div className="flex justify-between">
                  <div className="h-2 w-16 bg-zinc-300 rounded-full" />
                  <div className="h-2 w-8 bg-zinc-300 rounded-full" />
                </div>
                <div className="h-2 bg-zinc-200 rounded-full overflow-hidden">
                  <div className="h-full w-3/5 bg-zinc-300 rounded-full" />
                </div>
              </div>
            </div>

            {/* Notify button */}
            <button
              type="button"
              className="
                inline-flex items-center gap-2
                bg-zinc-900 text-white
                text-[13px] font-medium
                px-4 py-2.5 rounded-lg
                hover:bg-zinc-700 active:scale-95
                transition-all duration-150 shadow-sm
              "
            >
              <Bell className="w-3.5 h-3.5" strokeWidth={2} />
              Notify me when it&apos;s ready
            </button>

          </div>
        </div>
      </AppShell>
  )
}
