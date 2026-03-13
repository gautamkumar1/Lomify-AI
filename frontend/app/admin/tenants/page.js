'use client'

import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import AdminShell from '@/components/AdminShell'
import { mockTenants } from '@/lib/mockData'

const STATUS_STYLES = {
  active:   'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800',
  inactive: 'bg-zinc-100 text-zinc-500 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700',
  trial:    'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800',
}

const PLAN_STYLES = {
  Enterprise: 'text-violet-600 dark:text-violet-400 font-semibold',
  Pro:        'text-blue-600 dark:text-blue-400 font-semibold',
  Starter:    'text-gray-500 dark:text-zinc-400',
}

export default function TenantsPage() {
  const { t } = useTranslation()
  const [search, setSearch] = useState('')

  const filtered = mockTenants.filter(ten =>
    ten.name.toLowerCase().includes(search.toLowerCase())
  )
  const activeCount = mockTenants.filter(t => t.status === 'active').length

  return (
      <AdminShell
        title={t('tenants') || 'Tenants'}
        subtitle={`${mockTenants.length} total · ${activeCount} active`}
        actions={
          <button className="flex items-center gap-2 px-3.5 py-1.5 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold rounded-lg hover:opacity-90 transition-opacity">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M6 1v10M1 6h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
            </svg>
            New Tenant
          </button>
        }
      >
        {/* Stats row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {[
            { label: 'Total Tenants',  value: mockTenants.length,  color: 'text-gray-900 dark:text-zinc-100' },
            { label: 'Active',         value: activeCount,          color: 'text-emerald-600 dark:text-emerald-400' },
            { label: 'Trial',          value: mockTenants.filter(t => t.status === 'trial').length,    color: 'text-amber-600 dark:text-amber-400' },
            { label: 'Inactive',       value: mockTenants.filter(t => t.status === 'inactive').length, color: 'text-zinc-400' },
          ].map(stat => (
            <div key={stat.label} className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl px-4 py-3.5">
              <p className="text-xs text-gray-400 dark:text-zinc-500 mb-1">{stat.label}</p>
              <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <svg width="15" height="15" viewBox="0 0 15 15" fill="none" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
            <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.3"/>
            <path d="M9.5 9.5l3 3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
          </svg>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search tenants…"
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 dark:border-zinc-700 rounded-lg text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900 focus:border-blue-300 dark:bg-zinc-900 dark:text-zinc-100 transition-all"
          />
        </div>

        {/* Table */}
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[640px]">
              <thead className="bg-gray-50 dark:bg-zinc-800/60 border-b border-gray-200 dark:border-zinc-700">
                <tr>
                  {['Tenant', 'Plan', 'Users', 'Storage', 'Tokens', 'Status', 'Created'].map(h => (
                    <th key={h} className="text-left text-[11px] font-semibold text-gray-400 dark:text-zinc-500 uppercase tracking-wide px-5 py-3">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-zinc-800">
                {filtered.map(ten => (
                  <tr key={ten.id} className="hover:bg-gray-50 dark:hover:bg-zinc-800/40 transition-colors cursor-pointer group">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-zinc-200 to-zinc-300 dark:from-zinc-700 dark:to-zinc-600 flex items-center justify-center text-xs font-bold text-zinc-600 dark:text-zinc-300 shrink-0">
                          {ten.name[0]}
                        </div>
                        <span className="font-medium text-gray-900 dark:text-zinc-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">{ten.name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={PLAN_STYLES[ten.plan] || 'text-gray-500'}>{ten.plan}</span>
                    </td>
                    <td className="px-5 py-3.5 text-gray-500 dark:text-zinc-400">{ten.users}</td>
                    <td className="px-5 py-3.5 text-gray-500 dark:text-zinc-400 whitespace-nowrap">{ten.storage}</td>
                    <td className="px-5 py-3.5 text-gray-500 dark:text-zinc-400">{ten.tokens}</td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium capitalize ${STATUS_STYLES[ten.status] || ''}`}>
                        {ten.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-gray-400 dark:text-zinc-500 text-xs whitespace-nowrap">{ten.created}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </AdminShell>
  )
}