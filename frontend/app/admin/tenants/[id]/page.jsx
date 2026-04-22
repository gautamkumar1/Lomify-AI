'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, Trash2 } from 'lucide-react'
import {
  useGetBranchesQuery,
  useGetTenantUsersQuery,
  useGetTenantsQuery,
  useHardDeleteUserMutation,
  useInviteUserMutation,
  useDeleteTenantMutation,
  useUpdateTenantMutation,
  useUpdateUserMutation,
} from '@/lib/ApiSlice'
import { PageWrapper } from '@/components/ui/page-wrapper'
import { PageScrollLayout } from '@/components/ui/page-scroll-layout'
import ConfirmModal from '@/components/ui/confirm-modal'
import { showError, showSuccess } from '@/lib/toast'

export default function TenantDetailPage() {
  const { t } = useTranslation()
  const params = useParams()
  const router = useRouter()
  const tenantId = params?.id

  const { data: tenantsData } = useGetTenantsQuery()
  const { data: branchesData } = useGetBranchesQuery()
  const { data: usersData } = useGetTenantUsersQuery(tenantId, { skip: !tenantId })
  const [updateTenant, { isLoading: isUpdatingTenant }] = useUpdateTenantMutation()
  const [updateUser, { isLoading: isUpdatingUser }] = useUpdateUserMutation()
  const [inviteUser, { isLoading: isInviting }] = useInviteUserMutation()
  const [hardDeleteUser, { isLoading: isDeletingUser }] = useHardDeleteUserMutation()
  const [deleteTenant, { isLoading: isDeletingTenant }] = useDeleteTenantMutation()

  const tenant = useMemo(
    () => (tenantsData?.tenants ?? []).find((tnt) => tnt.id === tenantId),
    [tenantsData, tenantId]
  )
  const branches = branchesData?.branches ?? []
  const users = usersData?.users ?? []
  const activeUsers = users.filter((user) => user.is_active).length

  const [editMode, setEditMode] = useState(false)
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [branchId, setBranchId] = useState('')
  const [seatLimit, setSeatLimit] = useState(10)
  const [isActive, setIsActive] = useState(true)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteSuccess, setInviteSuccess] = useState('')
  const [inviteError, setInviteError] = useState('')
  const [tenantMessage, setTenantMessage] = useState('')
  const [error, setError] = useState('')
  const [pendingDelete, setPendingDelete] = useState(null)

  const seedEditValues = () => {
    if (!tenant) return
    setName(tenant.name)
    setSlug(tenant.slug)
    setBranchId(tenant.branch_id || '')
    setSeatLimit(tenant.seat_limit)
    setIsActive(tenant.is_active)
  }

  const onSaveTenant = async () => {
    if (!tenant) return
    setError('')
    setTenantMessage('')
    try {
      await updateTenant({
        id: tenant.id,
        name: name.trim(),
        slug: slug.trim(),
        branch_id: branchId || null,
        seat_limit: Math.max(1, Number(seatLimit) || 1),
        is_active: isActive,
      }).unwrap()
      setEditMode(false)
      setTenantMessage(t('tenantUpdated') || 'Tenant updated')
    } catch (err) {
      setError(err?.data?.detail || t('failedToUpdateTenant') || 'Failed to update tenant')
    }
  }

  const onToggleUser = async (user) => {
    if (!tenant) return
    setError('')
    try {
      await updateUser({
        id: user.id,
        tenant_id: tenant.id,
        is_active: !user.is_active,
      }).unwrap()
    } catch (err) {
      setError(err?.data?.detail || t('failedToUpdateUser') || 'Failed to update user')
    }
  }

  const onHardDeleteUser = async (user) => {
    if (!tenant || !user) return
    try {
      const result = await hardDeleteUser({ id: user.id, tenantId: tenant.id }).unwrap()
      const failureCount = result?.external_failures?.length || 0
      if (failureCount > 0) {
        showError(
          'SOMETHING_WENT_WRONG',
          `User deleted, but ${failureCount} external cleanup step(s) failed.`
        )
      } else {
        showSuccess('UPLOAD_SUCCESS', 'User deleted successfully')
      }
      setPendingDelete(null)
    } catch (err) {
      showError('SOMETHING_WENT_WRONG', err?.data?.detail || 'Failed to delete user')
    }
  }

  const onHardDeleteTenant = async (tenantForDelete) => {
    if (!tenant) return
    const targetTenant = tenantForDelete || tenant
    try {
      const result = await deleteTenant(targetTenant.id).unwrap()
      const failureCount = result?.external_failures?.length || 0
      if (failureCount > 0) {
        showError(
          'SOMETHING_WENT_WRONG',
          `Tenant deleted, but ${failureCount} external cleanup step(s) failed.`
        )
      } else {
        showSuccess('UPLOAD_SUCCESS', 'Tenant deleted successfully')
      }
      setPendingDelete(null)
      router.push('/admin/tenants')
    } catch (err) {
      showError('SOMETHING_WENT_WRONG', err?.data?.detail || 'Failed to delete tenant')
    }
  }

  const onInvite = async () => {
    if (!tenant) return
    const email = inviteEmail.trim()
    setInviteError('')
    setError('')
    try {
      await inviteUser({ tenant_id: tenant.id, email }).unwrap()
      setInviteSuccess(t('invitationSentTo', { email }))
      setInviteEmail('')
    } catch (err) {
      setInviteSuccess('')
      const detail = err?.data?.detail
      const detailStr =
        typeof detail === 'string'
          ? detail
          : Array.isArray(detail)
            ? detail.map((d) => (typeof d === 'string' ? d : d?.msg || JSON.stringify(d))).join(' ')
            : t('failedToSendInvite') || 'Failed to send invite'
      setInviteError(detailStr)
    }
  }

  if (!tenant) {
    return (
      <PageWrapper className="flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden">
        <PageScrollLayout>
          <div className="space-y-5 pb-10">
            <Link
              href="/admin/tenants"
              className="inline-flex items-center gap-2 text-[13px] font-medium text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-500 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={2} />
              {t('tenants') || 'Tenants'}
            </Link>
            <p className="text-sm text-gray-500 dark:text-zinc-400">{t('tenantNotFound') || 'Tenant not found'}</p>
          </div>
        </PageScrollLayout>
      </PageWrapper>
    )
  }

  const seatLimitReached = activeUsers >= tenant.seat_limit

  return (
    <PageWrapper className="flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden">
      <PageScrollLayout>
        <div className="space-y-5 pb-10">
          <Link
            href="/admin/tenants"
            className="inline-flex items-center gap-2 text-[13px] font-medium text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-500 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={2} />
            {t('tenants') || 'Tenants'}
          </Link>

          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="text-xl md:text-2xl font-semibold text-gray-900 dark:text-zinc-100">{tenant.name}</h1>
              <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">{t('tenantDetails') || 'Tenant Details'}</p>
            </div>
            {!editMode ? (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    seedEditValues()
                    setEditMode(true)
                  }}
                  className="px-3.5 py-2 rounded-lg text-sm font-medium border border-gray-200 dark:border-zinc-700"
                >
                  {t('edit') || 'Edit'}
                </button>
                <button
                  type="button"
                  onClick={() => setPendingDelete({ type: 'tenant', payload: tenant })}
                  disabled={isDeletingTenant}
                  className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-50"
                  title={t('delete') || 'Delete'}
                  aria-label={`${t('delete') || 'Delete'} ${tenant.name}`}
                >
                  <Trash2 className="w-4 h-4" strokeWidth={1.8} />
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onSaveTenant}
                  disabled={isUpdatingTenant}
                  className="px-3.5 py-2 rounded-lg text-sm font-medium bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 disabled:opacity-50"
                >
                  {t('save') || 'Save'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditMode(false)}
                  className="px-3.5 py-2 rounded-lg text-sm font-medium border border-gray-200 dark:border-zinc-700"
                >
                  {t('cancel') || 'Cancel'}
                </button>
              </div>
            )}
          </div>
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl p-5 mb-4">
        {!editMode ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
            <p className="text-gray-900 dark:text-zinc-100"><span className="text-gray-500 dark:text-zinc-400">{t('name') || 'Name'}:</span> {tenant.name}</p>
            <p className="text-gray-900 dark:text-zinc-100"><span className="text-gray-500 dark:text-zinc-400">{t('slugLabel') || 'Slug'}:</span> {tenant.slug}</p>
            <p className="text-gray-900 dark:text-zinc-100"><span className="text-gray-500 dark:text-zinc-400">{t('branch') || 'Branch'}:</span> {tenant.branch_name || '-'}</p>
            <p className="text-gray-900 dark:text-zinc-100"><span className="text-gray-500 dark:text-zinc-400">{t('seatLimit') || 'Seat Limit'}:</span> {tenant.seat_limit}</p>
            <p className="text-gray-900 dark:text-zinc-100"><span className="text-gray-500 dark:text-zinc-400">{t('isActive') || 'Active'}:</span> {tenant.is_active ? (t('yes') || 'Yes') : (t('no') || 'No')}</p>
            <p className="text-gray-900 dark:text-zinc-100"><span className="text-gray-500 dark:text-zinc-400">{t('createdAt') || 'Created At'}:</span> {tenant.created_at ? new Date(tenant.created_at).toLocaleString() : '-'}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input value={name} onChange={(e) => setName(e.target.value)} className="px-3 py-2 rounded-lg border border-gray-200 dark:border-zinc-700 bg-transparent text-gray-900 dark:text-zinc-100 placeholder-gray-400 dark:placeholder-zinc-500" />
            <input value={slug} onChange={(e) => setSlug(e.target.value)} className="px-3 py-2 rounded-lg border border-gray-200 dark:border-zinc-700 bg-transparent text-gray-900 dark:text-zinc-100 placeholder-gray-400 dark:placeholder-zinc-500" />
            <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="px-3 py-2 rounded-lg border border-gray-200 dark:border-zinc-700 bg-transparent text-gray-900 dark:text-zinc-100">
              <option value="">-</option>
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>{branch.name}</option>
              ))}
            </select>
            <input type="number" min={1} value={seatLimit} onChange={(e) => setSeatLimit(e.target.value)} className="px-3 py-2 rounded-lg border border-gray-200 dark:border-zinc-700 bg-transparent text-gray-900 dark:text-zinc-100" />
            <label className="text-sm text-gray-600 dark:text-zinc-300 flex items-center gap-2">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="accent-zinc-900 dark:accent-zinc-100" />
              {t('isActive') || 'Active'}
            </label>
          </div>
        )}
        {tenantMessage ? (
          <p className="text-sm text-emerald-600 dark:text-emerald-400 mt-3">{tenantMessage}</p>
        ) : null}
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl p-5 mb-4">
        <h2 className="text-sm font-semibold text-gray-900 dark:text-zinc-100 mb-3">{t('inviteUser') || 'Invite User'}</h2>
        <div className="flex flex-col md:flex-row gap-2">
          <input
            type="email"
            value={inviteEmail}
            onChange={(e) => {
              setInviteEmail(e.target.value)
              setInviteSuccess('')
              setInviteError('')
            }}
            placeholder={t('email_address') || 'email@example.com'}
            className="flex-1 px-3 py-2 rounded-lg border border-gray-200 dark:border-zinc-700 bg-transparent text-gray-900 dark:text-zinc-100 placeholder-gray-400 dark:placeholder-zinc-500"
          />
          <button
            type="button"
            onClick={onInvite}
            disabled={isInviting || seatLimitReached || !inviteEmail.trim()}
            className="px-3.5 py-2 rounded-lg text-sm font-medium bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 disabled:opacity-50 shrink-0"
          >
            {isInviting ? (t('sendingInvite') || 'Sending…') : (t('sendInvite') || 'Send Invite')}
          </button>
        </div>
        {seatLimitReached && <p className="text-xs text-zinc-800 dark:text-zinc-500 mt-2">{t('seatLimitReached') || 'Seat limit reached'}</p>}
        {inviteSuccess ? (
          <div
            className="mt-3 rounded-lg border border-emerald-200/90 bg-emerald-50/90 px-3 py-2.5 dark:border-emerald-800/60 dark:bg-emerald-950/35"
            role="status"
          >
            <p className="text-sm font-medium text-emerald-900 dark:text-emerald-100">{inviteSuccess}</p>
          </div>
        ) : null}
        {inviteError ? (
          <div
            className="mt-3 rounded-lg border border-red-200/90 bg-red-50/90 px-3 py-2.5 dark:border-red-900/50 dark:bg-red-950/35"
            role="alert"
          >
            <p className="text-sm text-red-800 dark:text-red-200">{inviteError}</p>
          </div>
        ) : null}
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-gray-100 dark:border-zinc-800">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-zinc-100">{t('usersForTenant') || 'Users'}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[800px]">
            <thead className="bg-gray-50 dark:bg-zinc-800/60 border-b border-gray-200 dark:border-zinc-700">
              <tr>
                {['email_address', 'full_name', 'isActive', 'admin', 'createdAt', 'actions'].map((key) => (
                  <th key={key} className="text-left text-[11px] font-semibold text-gray-400 dark:text-zinc-500 uppercase tracking-wide px-5 py-3">
                    {t(key) || key}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-zinc-800">
              {users.map((user) => (
                <tr key={user.id} className={`hover:bg-gray-50 dark:hover:bg-zinc-800/40 ${!user.is_active ? 'opacity-60' : ''}`}>
                  <td className="px-5 py-3.5 text-gray-900 dark:text-zinc-100">{user.email}</td>
                  <td className="px-5 py-3.5 text-gray-700 dark:text-zinc-300">{user.full_name || '-'}</td>
                  <td className="px-5 py-3.5 text-gray-700 dark:text-zinc-300">{user.is_active ? (t('active') || 'Active') : (t('inactive') || 'Inactive')}</td>
                  <td className="px-5 py-3.5 text-gray-700 dark:text-zinc-300">{user.is_superuser ? (t('yes') || 'Yes') : (t('no') || 'No')}</td>
                  <td className="px-5 py-3.5 text-gray-500 dark:text-zinc-400">{user.created_at ? new Date(user.created_at).toLocaleString() : '-'}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => onToggleUser(user)}
                        disabled={isUpdatingUser}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium border border-gray-200 dark:border-zinc-700 bg-transparent transition-all duration-150 hover:bg-gray-100 dark:hover:bg-zinc-800 active:scale-95 ${
                          user.is_active ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'
                        }`}
                      >
                        {user.is_active ? (t('deactivate') || 'Deactivate') : (t('activate') || 'Activate')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDelete({ type: 'user', payload: user })}
                        disabled={isDeletingUser}
                        className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-50"
                        title={t('delete') || 'Delete'}
                        aria-label={`${t('delete') || 'Delete'} ${user.email}`}
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.8} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {error ? (
        <p className="text-sm text-red-600 dark:text-red-400 mt-3">{error}</p>
      ) : null}
      <ConfirmModal
        open={!!pendingDelete}
        title={t('delete') || 'Delete'}
        description={
          pendingDelete?.type === 'tenant'
            ? `Delete tenant "${pendingDelete.payload?.name}" permanently? This cannot be undone.`
            : pendingDelete?.type === 'user'
              ? `Delete user "${pendingDelete.payload?.email}" permanently? This cannot be undone.`
              : ''
        }
        confirmLabel={t('delete') || 'Delete'}
        isLoading={isDeletingTenant || isDeletingUser}
        onConfirm={() => {
          if (pendingDelete?.type === 'tenant') {
            return onHardDeleteTenant(pendingDelete.payload)
          }
          if (pendingDelete?.type === 'user') {
            return onHardDeleteUser(pendingDelete.payload)
          }
          return undefined
        }}
        onCancel={() => setPendingDelete(null)}
      />
        </div>
      </PageScrollLayout>
    </PageWrapper>
  )
}
