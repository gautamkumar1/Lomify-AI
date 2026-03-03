'use client'
// app/memory/page.js

import { useState } from 'react'
import AppShell from '@/components/layout/AppShell'
import { mockMemories } from '@/lib/mockData'
import { useI18n } from '@/lib/i18n'

export default function MemoryPage() {
  const { t } = useI18n()
  const [memories, setMemories] = useState(mockMemories)

  const remove = (id) => setMemories((prev) => prev.filter((m) => m.id !== id))

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto px-4 md:px-8 py-6 md:py-8">
        <h1 className="text-xl md:text-2xl font-semibold text-gray-900 mb-1">{t.memoryTitle}</h1>
        <p className="text-sm text-gray-500 mb-6">{t.memorySubtitle}</p>
        <div className="space-y-3">
          {memories.map((mem) => (
            <div key={mem.id} className="bg-white border border-gray-200 rounded-xl px-4 md:px-5 py-4 flex items-start justify-between gap-4 hover:border-gray-300 transition-colors group">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-2 flex-shrink-0" />
                <p className="text-sm text-gray-800">{mem.content}</p>
              </div>
              <div className="flex items-center gap-3 flex-shrink-0">
                <span className="text-xs text-gray-400 hidden sm:block">{mem.created}</span>
                <button
                  type="button"
                  onClick={() => remove(mem.id)}
                  className="text-gray-300 hover:text-red-400 transition-colors p-0.5 opacity-0 group-hover:opacity-100"
                >
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path d="M2 3.5h10M5 3.5V2h4v1.5M4.5 3.5v7.5a1 1 0 001 1h3a1 1 0 001-1V3.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  )
}
