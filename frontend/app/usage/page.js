'use client'
// app/usage/page.js

import AppShell from '@/components/layout/AppShell'
import { mockUser } from '@/lib/mockData'
import { tokenPercent } from '@/lib/utils'
import { useI18n } from '@/lib/i18n'

export default function UsagePage() {
  const { t } = useI18n()
  const pct = tokenPercent(mockUser.tokensUsed, mockUser.tokensTotal)

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto px-4 md:px-8 py-6 md:py-8">
        <h1 className="text-xl md:text-2xl font-semibold text-gray-900 mb-1">{t.usageTitle}</h1>
        <p className="text-sm text-gray-500 mb-6 md:mb-8">{t.usageSubtitle}</p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          {[
            { label: t.tokensUsedStat, value: '42k', sub: `${t.ofTotal} ${Math.round(mockUser.tokensTotal/1000)}k total` },
            { label: t.docsEmbedded, value: '5', sub: `89 ${t.totalChunks}` },
            { label: t.activeChats, value: '5', sub: t.thisMonth },
          ].map(({ label, value, sub }) => (
            <div key={label} className="bg-white border border-gray-200 rounded-xl p-4 md:p-5">
              <p className="text-sm text-gray-500 mb-1">{label}</p>
              <p className="text-2xl font-semibold text-gray-900">{value}</p>
              <p className="text-xs text-gray-400 mt-1">{sub}</p>
            </div>
          ))}
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-5 md:p-6">
          <div className="flex justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">{t.tokenUsage}</span>
            <span className="text-sm text-gray-500">{pct}%</span>
          </div>
          <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${pct}%`, background: pct > 80 ? '#EF4444' : pct > 60 ? '#F59E0B' : '#3B82F6' }}
            />
          </div>
          <div className="flex justify-between mt-2 text-xs text-gray-400">
            <span>0</span>
            <span>{Math.round(mockUser.tokensUsed / 1000)}k {t.tokensUsed}</span>
            <span>{Math.round(mockUser.tokensTotal / 1000)}k</span>
          </div>
        </div>
      </div>
    </AppShell>
  )
}
