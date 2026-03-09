// 'use client'
// // app/usage/page.js

// import AppShell from '@/components/layout/AppShell'
// import { mockUser } from '@/lib/mockData'
// import { tokenPercent } from '@/lib/utils'
// import { useTranslation } from 'react-i18next'
// import ProtectedRoute from '@/components/auth/ProtectedRoute'

// export default function UsagePage() {
//   const { t } = useTranslation()
//   const pct = tokenPercent(mockUser.tokensUsed, mockUser.tokensTotal)

//   return (
//     <ProtectedRoute>
//       <AppShell>
//         <div className="max-w-4xl mx-auto px-4 md:px-8 py-6 md:py-8">
//         {/* <h1 className="text-xl md:text-2xl font-semibold text-gray-900 mb-1">{t('usageTitle')}</h1>
//         <p className="text-sm text-gray-500 mb-6 md:mb-8">{t('usageSubtitle')}</p>

//         <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
//           {[
//             { label: t('tokensUsedStat'), value: '42k', sub: `${t('ofTotal')} ${Math.round(mockUser.tokensTotal/1000)}k total` },
//             { label: t.docsEmbedded, value: '5', sub: `89 ${t('totalChunks')}` },
//             { label: t('activeChats'), value: '5', sub: t('thisMonth') },
//           ].map(({ label, value, sub }) => (
//             <div key={label} className="bg-white border border-gray-200 rounded-xl p-4 md:p-5">
//               <p className="text-sm text-gray-500 mb-1">{label}</p>
//               <p className="text-2xl font-semibold text-gray-900">{value}</p>
//               <p className="text-xs text-gray-400 mt-1">{sub}</p>
//             </div>
//           ))}
//         </div>

//         <div className="bg-white border border-gray-200 rounded-xl p-5 md:p-6">
//           <div className="flex justify-between mb-2">
//             <span className="text-sm font-medium text-gray-700">{t('tokenUsage')}</span>
//             <span className="text-sm text-gray-500">{pct}%</span>
//           </div>
//           <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
//             <div
//               className="h-full rounded-full transition-all"
//               style={{ width: `${pct}%`, background: pct > 80 ? '#EF4444' : pct > 60 ? '#F59E0B' : '#3B82F6' }}
//             />
//           </div>
//           <div className="flex justify-between mt-2 text-xs text-gray-400">
//             <span>0</span>
//             <span>{Math.round(mockUser.tokensUsed / 1000)}k {t.tokensUsed}</span>
//             <span>{Math.round(mockUser.tokensTotal / 1000)}k</span>
//           </div>
//         </div> */}
//         <p>Soon Available</p>
//       </div>
//     </AppShell>
//     </ProtectedRoute>
//   )
// }

'use client'

import AppShell from '@/components/layout/AppShell'
import { useTranslation } from 'react-i18next'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
import { BarChart3, Sparkles, Bell } from 'lucide-react'

export default function UsagePage() {
  const { t } = useTranslation()

  return (
    <ProtectedRoute>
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
    </ProtectedRoute>
  )
}
