'use client'

import { useRouter } from 'next/navigation'
import { useTranslation } from 'react-i18next'
import { useGetTenantsQuery } from '@/lib/ApiSlice'
import { LumaSpin } from '@/components/ui/luma-spin'
import { PageWrapper } from '@/components/ui/page-wrapper'
import { PageScrollLayout } from '@/components/ui/page-scroll-layout'

export default function TenantsPage() {
  const router = useRouter()
  const { t } = useTranslation()
  const { data, isLoading } = useGetTenantsQuery()

  const tenants = data?.tenants ?? []

  return (
    <PageWrapper className="flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden">
      <PageScrollLayout
        header={(
          <div className="mb-7 flex items-center justify-between gap-3">
            <div>
              <h1 className="text-xl md:text-2xl font-semibold text-gray-900 dark:text-zinc-100">{t('tenants') || 'Tenants'}</h1>
              <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">{tenants.length} {t('total') || 'total'}</p>
            </div>
            <button
              type="button"
              onClick={() => router.push('/admin/tenants/new')}
              className="px-3.5 py-2 rounded-lg text-sm font-medium bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
            >
              {t('newTenant') || 'New Tenant'}
            </button>
          </div>
        )}
      >
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[850px]">
              <thead className="bg-gray-50 dark:bg-zinc-800/60 border-b border-gray-200 dark:border-zinc-700">
                <tr>
                  {['name', 'slugLabel', 'branch', 'seatLimit', 'activeCount', 'isActive'].map((key) => (
                    <th key={key} className="text-left text-[11px] font-semibold text-gray-400 dark:text-zinc-500 uppercase tracking-wide px-5 py-3">
                      {t(key) || key}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-zinc-800">
                {isLoading && (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <LumaSpin size="sm" />
                        <span className="text-[12px] text-zinc-400">{t('loadingEllipsis')}</span>
                      </div>
                    </td>
                  </tr>
                )}
                {!isLoading && tenants.map((tenant) => (
                  <tr
                    key={tenant.id}
                    onClick={() => router.push(`/admin/tenants/${tenant.id}`)}
                    className={`cursor-pointer hover:bg-gray-50 dark:hover:bg-zinc-800/40 ${!tenant.is_active ? 'opacity-60' : ''}`}
                  >
                    <td className="px-5 py-3.5 font-medium text-gray-900 dark:text-zinc-100">{tenant.name}</td>
                    <td className="px-5 py-3.5 text-gray-500 dark:text-zinc-400">{tenant.slug}</td>
                    <td className="px-5 py-3.5 text-gray-500 dark:text-zinc-400">{tenant.branch_name || '-'}</td>
                    <td className="px-5 py-3.5 text-gray-500 dark:text-zinc-400">{tenant.seat_limit}</td>
                    <td className="px-5 py-3.5 text-gray-500 dark:text-zinc-400">{tenant.active_user_count}</td>
                    <td className="px-5 py-3.5">
                      {tenant.is_active ? (t('active') || 'Active') : (t('inactive') || 'Inactive')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </PageScrollLayout>
    </PageWrapper>
  )
}
