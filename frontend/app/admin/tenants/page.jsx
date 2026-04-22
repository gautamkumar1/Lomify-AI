'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Trash2 } from 'lucide-react'
import { useDeleteTenantMutation, useGetTenantsQuery } from '@/lib/ApiSlice'
import { LumaSpin } from '@/components/ui/luma-spin'
import { PageWrapper } from '@/components/ui/page-wrapper'
import { PageScrollLayout } from '@/components/ui/page-scroll-layout'
import ConfirmModal from '@/components/ui/confirm-modal'
import { showError, showSuccess } from '@/lib/toast'

export default function TenantsPage() {
  const router = useRouter()
  const { t } = useTranslation()
  const { data, isLoading } = useGetTenantsQuery()
  const [deleteTenant, { isLoading: isDeletingTenant }] = useDeleteTenantMutation()
  const [tenantToDelete, setTenantToDelete] = useState(null)

  const tenants = data?.tenants ?? []

  const onDeleteTenant = async () => {
    if (!tenantToDelete) return
    try {
      const result = await deleteTenant(tenantToDelete.id).unwrap()
      const failureCount = result?.external_failures?.length || 0
      if (failureCount > 0) {
        showError(
          'SOMETHING_WENT_WRONG',
          `Tenant deleted, but ${failureCount} external cleanup step(s) failed.`
        )
      } else {
        showSuccess('UPLOAD_SUCCESS', 'Tenant deleted successfully')
      }
      setTenantToDelete(null)
    } catch (err) {
      showError('SOMETHING_WENT_WRONG', err?.data?.detail || 'Failed to delete tenant')
    }
  }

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
                  {['name', 'slugLabel', 'branch', 'seatLimit', 'activeCount', 'isActive', 'actions'].map((key) => (
                    <th key={key} className="text-left text-[11px] font-semibold text-gray-400 dark:text-zinc-500 uppercase tracking-wide px-5 py-3">
                      {t(key) || key}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-zinc-800">
                {isLoading && (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center">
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
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        disabled={isDeletingTenant}
                        onClick={(e) => {
                          e.stopPropagation()
                          setTenantToDelete(tenant)
                        }}
                        className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-50"
                        title={t('delete') || 'Delete'}
                        aria-label={`${t('delete') || 'Delete'} ${tenant.name}`}
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.8} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <ConfirmModal
          open={!!tenantToDelete}
          title={t('delete') || 'Delete'}
          description={
            tenantToDelete
              ? `Delete tenant "${tenantToDelete.name}" permanently? This cannot be undone.`
              : ''
          }
          confirmLabel={t('delete') || 'Delete'}
          isLoading={isDeletingTenant}
          onConfirm={onDeleteTenant}
          onCancel={() => setTenantToDelete(null)}
        />
      </PageScrollLayout>
    </PageWrapper>
  )
}
