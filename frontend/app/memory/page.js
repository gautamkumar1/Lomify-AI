'use client'
import AppShell from '@/components/layout/AppShell'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
import { Brain, Sparkles, Bell } from 'lucide-react'

export default function MemoryPage() {
  return (
      <AppShell>
        <div className="max-w-2xl mx-auto px-4 md:px-8 py-6 md:py-8 h-full flex items-center justify-center">
          <div className="flex flex-col items-center text-center max-w-sm">            
                        <div className="relative mb-6">
              <div className="w-16 h-16 rounded-2xl bg-zinc-100 flex items-center justify-center">
                <Brain className="w-7 h-7 text-zinc-400" strokeWidth={1.5} />
              </div>
              <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-zinc-900 flex items-center justify-center">
                <Sparkles className="w-2.5 h-2.5 text-white" strokeWidth={2} />
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-100 text-zinc-500 text-[11px] font-semibold uppercase tracking-wider mb-4">
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
              Coming soon
            </span>

            {/* Heading */}
            <h1 className="text-[22px] font-bold text-zinc-900 tracking-tight mb-2">
              Memory
            </h1>
            <p className="text-[13px] text-zinc-400 leading-relaxed mb-8">
              LomexAI will remember context across conversations — preferences, decisions, and key facts — so every session feels like a continuation, not a fresh start.
            </p>

            {/* Skeleton preview */}
            <div className="w-full space-y-2.5 mb-8 opacity-40 pointer-events-none select-none">
              {[80, 60, 92, 50, 72].map((w, i) => (
                <div key={i} className="bg-zinc-100 rounded-xl px-4 py-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 flex-1">
                    <div className="w-1.5 h-1.5 rounded-full bg-violet-300 shrink-0" />
                    <div className="h-2 bg-zinc-300 rounded-full" style={{ width: `${w}%` }} />
                  </div>
                  <div className="h-2 w-10 bg-zinc-200 rounded-full shrink-0" />
                </div>
              ))}
            </div>

            {/* Notify button */}
            <button
              type="button"
              className="
                inline-flex items-center gap-2
                bg-zinc-900 text-white
                text-[13px] font-medium
                px-4 py-2.5 rounded-lg
                hover:bg-zinc-900 active:scale-95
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