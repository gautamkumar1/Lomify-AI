'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslation } from 'react-i18next'
import { useCreateTenantMutation, useGetBranchesQuery } from '@/lib/ApiSlice'

function slugify(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
}

export default function NewTenantPage() {
  const router = useRouter()
  const { t } = useTranslation()
  const { data: branchesData } = useGetBranchesQuery()
  const [createTenant, { isLoading }] = useCreateTenantMutation()

  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)
  const [branchId, setBranchId] = useState('')
  const [seatLimit, setSeatLimit] = useState(10)
  const [error, setError] = useState('')

  const activeBranches = useMemo(
    () => (branchesData?.branches ?? []).filter((b) => b.is_active),
    [branchesData]
  )

  useEffect(() => {
    if (!slugTouched) {
      setSlug(slugify(name))
    }
  }, [name, slugTouched])

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const created = await createTenant({
        name: name.trim(),
        slug: slugify(slug),
        branch_id: branchId || null,
        seat_limit: Math.max(1, Number(seatLimit) || 1),
      }).unwrap()
      router.push(`/admin/tenants/${created.id}`)
    } catch (err) {
      setError(err?.data?.detail || t('failedToCreateTenant') || 'Failed to create tenant')
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-8 py-7 md:py-10">
      <div className="mb-7">
        <h1 className="text-xl md:text-2xl font-semibold text-gray-900 dark:text-zinc-100">{t('newTenant') || 'New Tenant'}</h1>
      </div>

      <form onSubmit={onSubmit} className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl p-5">
        <div className="grid grid-cols-1 gap-3">
          <label className="text-sm text-gray-600 dark:text-zinc-300">
            {t('companyName') || 'Company Name'}
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-zinc-700 bg-transparent text-gray-900 dark:text-zinc-100 placeholder-gray-400 dark:placeholder-zinc-500"
              required
            />
          </label>

          <label className="text-sm text-gray-600 dark:text-zinc-300">
            {t('slugLabel') || 'Slug'}
            <input
              value={slug}
              onChange={(e) => {
                setSlugTouched(true)
                setSlug(e.target.value)
              }}
              className="mt-1 w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-zinc-700 bg-transparent text-gray-900 dark:text-zinc-100 placeholder-gray-400 dark:placeholder-zinc-500"
              required
            />
          </label>

          <label className="text-sm text-gray-600 dark:text-zinc-300">
            {t('branch') || 'Branch'}
            <select
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-zinc-700 bg-transparent text-gray-900 dark:text-zinc-100"
            >
              <option value="">-</option>
              {activeBranches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name}
                </option>
              ))}
            </select>
          </label>

          <label className="text-sm text-gray-600 dark:text-zinc-300">
            {t('seatLimit') || 'Seat Limit'}
            <input
              type="number"
              min={1}
              value={seatLimit}
              onChange={(e) => setSeatLimit(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-zinc-700 bg-transparent text-gray-900 dark:text-zinc-100"
            />
          </label>
        </div>

        {error && <p className="text-sm text-red-500 mt-3">{error}</p>}

        <div className="flex gap-2 mt-4">
          <button
            disabled={isLoading}
            className="px-3.5 py-2 rounded-lg text-sm font-medium bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 disabled:opacity-50"
          >
            {t('save') || 'Save'}
          </button>
          <button
            type="button"
            onClick={() => router.push('/admin/tenants')}
            className="px-3.5 py-2 rounded-lg text-sm font-medium border border-gray-200 dark:border-zinc-700"
          >
            {t('cancel') || 'Cancel'}
          </button>
        </div>
      </form>
    </div>
  )
}
