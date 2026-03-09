'use client'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import Link from 'next/link'
import Badge from '@/components/ui/Badge'
import { mockTenants } from '@/lib/mockData'
import AdminProtectedRoute from '@/components/auth/AdminProtectedRoute'

export default function ControlTowerPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState('')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  const filtered = mockTenants.filter((ten) =>
    ten.name.toLowerCase().includes(search.toLowerCase())
  )
  const activeCount = mockTenants.filter((ten) => ten.status === 'active').length

  const navItems = [
    { label: t('tenants'), icon: '👥', href: '/control-tower', active: true },
    { label: t('usageAnalytics'), icon: '📊', href: '/control-tower/analytics' },
    { label: t('systemHealth'), icon: '💓', href: '/control-tower/health' },
    { label: t('jobQueue'), icon: '⚙️', href: '/control-tower/jobs' },
    { label: t('logs'), icon: '📋', href: '/control-tower/logs' },
    { label: t('infrastructure'), icon: '🏗️', href: '/control-tower/infrastructure' },
    { label: t('security'), icon: '🔒', href: '/control-tower/security' },
  ]

  const navContent = (
    <nav className="flex flex-col gap-0.5 p-3">
      {navItems.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          onClick={() => setMobileNavOpen(false)}
          className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
            item.active ? 'bg-gray-100 text-gray-900 font-medium' : 'text-gray-500 hover:bg-gray-50 hover:text-gray-800'
          }`}
        >
          <span>{item.icon}</span>
          {item.label}
        </Link>
      ))}
    </nav>
  )

  return (
    <AdminProtectedRoute>
      <div className="flex h-screen bg-gray-50">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-56 bg-white border-r border-gray-200 flex-col flex-shrink-0">
        <div className="px-4 py-4 border-b border-gray-100 flex items-center gap-2">
          <Link href="/chat" className="text-gray-400 hover:text-gray-700 transition-colors p-0.5">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M10 12L6 8l4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </Link>
          <span className="font-semibold text-gray-900 text-sm">{t('controlTower')}</span>
        </div>
        {navContent}
      </aside>

      {/* Mobile nav overlay */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileNavOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-60 bg-white shadow-xl flex flex-col">
            <div className="px-4 py-4 border-b border-gray-100 flex items-center justify-between">
              <span className="font-semibold text-gray-900 text-sm">{t.controlTower}</span>
              <button type="button" onClick={() => setMobileNavOpen(false)} className="text-gray-400">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
              </button>
            </div>
            {navContent}
          </aside>
        </div>
      )}

      {/* Main */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        {/* Topbar */}
        <div className="flex items-center justify-between px-4 md:px-5 py-3 border-b border-gray-100 bg-white flex-shrink-0">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setMobileNavOpen(true)} className="md:hidden text-gray-500 p-1 -ml-1">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path d="M3 4.5h12M3 9h12M3 13.5h12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
              </svg>
            </button>
            <span className="text-xs font-semibold text-green-700 bg-green-50 border border-green-200 px-2.5 py-1 rounded-full">
              {t('production')}
            </span>
          </div>
          <div className="flex items-center gap-3 text-xs md:text-sm text-gray-500">
            <span className="hidden sm:flex items-center gap-1.5">
              <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                <circle cx="6.5" cy="6.5" r="5.5" stroke="#9CA3AF" strokeWidth="1.1"/>
                <path d="M6.5 1c-1.8 1.8-1.8 7.4 0 11M6.5 1c1.8 1.8 1.8 7.4 0 11M1 6.5h11" stroke="#9CA3AF" strokeWidth="1"/>
              </svg>
              Azure Sweden Central
            </span>
            <span>Admin</span>
          </div>
        </div>

        {/* Content */}
        <main className="flex-1 overflow-y-auto px-4 md:px-8 py-6 md:py-8">
          <div className="max-w-5xl mx-auto">
            <div className="mb-6">
              <h1 className="text-xl md:text-2xl font-semibold text-gray-900">{t('tenants')}</h1>
              <p className="text-sm text-gray-500 mt-1">
                {mockTenants.length} {t('tenantsCount')} · {activeCount} {t('activeCount')}
              </p>
            </div>

            <div className="relative mb-4">
              <svg width="15" height="15" viewBox="0 0 15 15" fill="none" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.3"/>
                <path d="M9.5 9.5l3 3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
              </svg>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.searchTenants}
                className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-300 transition-all"
              />
            </div>

            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[600px]">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      {[t('tenant'), t('plan'), t('users'), t('storage'), t('tokens'), t('status'), t('created')].map((h) => (
                        <th key={h} className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wide px-4 md:px-5 py-3">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filtered.map((ten) => (
                      <tr key={ten.id} className="hover:bg-gray-50 transition-colors cursor-pointer">
                        <td className="px-4 md:px-5 py-3.5 font-medium text-gray-900 whitespace-nowrap">{ten.name}</td>
                        <td className="px-4 md:px-5 py-3.5 text-gray-500 whitespace-nowrap">{ten.plan}</td>
                        <td className="px-4 md:px-5 py-3.5 text-gray-500">{ten.users}</td>
                        <td className="px-4 md:px-5 py-3.5 text-gray-500 whitespace-nowrap">{ten.storage}</td>
                        <td className="px-4 md:px-5 py-3.5 text-gray-500">{ten.tokens}</td>
                        <td className="px-4 md:px-5 py-3.5">
                          <Badge
                            status={ten.status}
                            label={t[ten.status] || ten.status}
                          />
                        </td>
                        <td className="px-4 md:px-5 py-3.5 text-gray-400 text-xs whitespace-nowrap">{ten.created}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
    </AdminProtectedRoute>
  )
}
