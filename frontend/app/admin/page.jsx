'use client'

import Link from 'next/link'
import { useTranslation } from 'react-i18next'
import { useGetBranchesQuery, useGetTenantsQuery } from '@/lib/ApiSlice'

export default function AdminDashboardPage() {
  const { t } = useTranslation()
  const { data: tenantsData } = useGetTenantsQuery()
  const { data: branchesData } = useGetBranchesQuery()

  const totalTenants = tenantsData?.tenants?.length ?? 0
  const activeBranches = (branchesData?.branches ?? []).filter((b) => b.is_active).length

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-8 py-7 md:py-10">
      <div className="mb-7">
        <h1 className="text-xl md:text-2xl font-semibold text-gray-900 dark:text-zinc-100">
          {t('dashboard') || 'Dashboard'}
        </h1>
        <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
          {t('controlTower') || 'Control Tower'}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl p-5">
          <p className="text-xs text-gray-400 dark:text-zinc-500 mb-1">{t('totalTenants') || 'Total Tenants'}</p>
          <p className="text-3xl font-bold text-gray-900 dark:text-zinc-100">{totalTenants}</p>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl p-5">
          <p className="text-xs text-gray-400 dark:text-zinc-500 mb-1">
            {t('totalActiveBranches') || 'Total Active Branches'}
          </p>
          <p className="text-3xl font-bold text-gray-900 dark:text-zinc-100">{activeBranches}</p>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl p-5">
        <h2 className="text-sm font-semibold text-gray-900 dark:text-zinc-100 mb-3">
          {t('quickActions') || 'Quick Actions'}
        </h2>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/tenants"
            className="px-3.5 py-2 rounded-lg text-sm font-medium bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
          >
            {t('manageTenants') || 'Manage Tenants'}
          </Link>
          <Link
            href="/admin/branches"
            className="px-3.5 py-2 rounded-lg text-sm font-medium border border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-zinc-200"
          >
            {t('manageBranches') || 'Manage Branches'}
          </Link>
        </div>
      </div>
    </div>
  )
}
