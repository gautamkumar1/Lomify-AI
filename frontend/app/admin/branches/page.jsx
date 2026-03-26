'use client'

import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useRouter } from 'next/navigation'
import { useCreateBranchMutation, useGetBranchesQuery, useUpdateBranchMutation } from '@/lib/ApiSlice'

export default function BranchesPage() {
  const { t } = useTranslation()
  const router = useRouter()
  const { data, isLoading } = useGetBranchesQuery()
  const [createBranch, { isLoading: isCreating }] = useCreateBranchMutation()
  const [updateBranch, { isLoading: isUpdating }] = useUpdateBranchMutation()

  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')

  const branches = useMemo(() => data?.branches ?? [], [data])

  const onCreate = async (e) => {
    e.preventDefault()
    setError('')
    if (!name.trim()) {
      setError(t('nameRequired') || 'Name is required')
      return
    }
    try {
      await createBranch({
        name: name.trim(),
        description: description.trim() || null,
      }).unwrap()
      setName('')
      setDescription('')
      setShowForm(false)
    } catch (err) {
      setError(err?.data?.detail || t('failedToCreateBranch') || 'Failed to create branch')
    }
  }

  const onToggle = async (branch) => {
    try {
      await updateBranch({ id: branch.id, is_active: !branch.is_active }).unwrap()
    } catch (_err) {
      setError(t('failedToUpdateBranch') || 'Failed to update branch')
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-8 py-7 md:py-10">
      <div className="mb-7 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-semibold text-gray-900 dark:text-zinc-100">{t('branches') || 'Branches'}</h1>
          <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">{branches.length} {t('total') || 'total'}</p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="px-3.5 py-2 rounded-lg text-sm font-medium bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
        >
          {t('newBranch') || 'New Branch'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={onCreate} className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl p-5 mb-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('name') || 'Name'}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-zinc-700 bg-transparent text-gray-900 dark:text-zinc-100 placeholder-gray-400 dark:placeholder-zinc-500"
            />
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('description') || 'Description'}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-zinc-700 bg-transparent text-gray-900 dark:text-zinc-100 placeholder-gray-400 dark:placeholder-zinc-500"
            />
          </div>
          {error && <p className="text-sm text-red-500 mt-2">{error}</p>}
          <div className="flex gap-2 mt-3">
            <button
              disabled={isCreating}
              className="px-3 py-1.5 rounded-lg text-sm font-medium bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 disabled:opacity-50"
            >
              {t('save') || 'Save'}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-3 py-1.5 rounded-lg text-sm font-medium border border-gray-200 dark:border-zinc-700"
            >
              {t('cancel') || 'Cancel'}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[700px]">
            <thead className="bg-gray-50 dark:bg-zinc-800/60 border-b border-gray-200 dark:border-zinc-700">
              <tr>
                {['name', 'description', 'isActive', 'createdAt', 'actions'].map((key) => (
                  <th key={key} className="text-left text-[11px] font-semibold text-gray-400 dark:text-zinc-500 uppercase tracking-wide px-5 py-3">
                    {t(key) || key}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-zinc-800">
              {!isLoading && branches.map((branch) => (
                <tr key={branch.id} className={`hover:bg-gray-50 dark:hover:bg-zinc-800/40 ${!branch.is_active ? 'opacity-60' : ''}`}>
                  <td className="px-5 py-3.5 font-medium text-gray-900 dark:text-zinc-100">{branch.name}</td>
                  <td className="px-5 py-3.5 text-gray-500 dark:text-zinc-400">{branch.description || '-'}</td>
                  <td className="px-5 py-3.5 text-gray-700 dark:text-zinc-300">{branch.is_active ? (t('active') || 'Active') : (t('inactive') || 'Inactive')}</td>
                  <td className="px-5 py-3.5 text-gray-500 dark:text-zinc-400">
                    {branch.created_at ? new Date(branch.created_at).toLocaleString() : '-'}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex gap-2 justify-end">
                      <button
                        type="button"
                        onClick={() => router.push(`/admin/branches/${branch.id}/documents`)}
                        className="px-2.5 py-1 rounded-md text-xs font-medium border border-gray-200 dark:border-zinc-700 bg-transparent text-zinc-700 dark:text-zinc-200 hover:bg-gray-100 dark:hover:bg-zinc-800 active:scale-95 transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {t('documents') || 'Documents'}
                      </button>
                      <button
                        onClick={() => onToggle(branch)}
                        disabled={isUpdating}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium 
                          border border-gray-200 dark:border-zinc-700 
                          bg-transparent
                          transition-all duration-150
                          cursor-pointer
                          hover:bg-gray-100 dark:hover:bg-zinc-800
                          active:scale-95
                          ${branch.is_active
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-green-600 dark:text-green-400'}
                          disabled:opacity-50 disabled:cursor-not-allowed`}
                      >
                        {branch.is_active ? (t('deactivate') || 'Deactivate') : (t('activate') || 'Activate')}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
