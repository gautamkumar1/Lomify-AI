'use client'

import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import {
  useCreateBranchMutation,
  useDeleteBranchMutation,
  useGetBranchesQuery,
  useUpdateBranchMutation,
} from '@/lib/ApiSlice'
import { LumaSpin } from '@/components/ui/luma-spin'
import { PageWrapper, itemVariants } from '@/components/ui/page-wrapper'
import { PageScrollLayout } from '@/components/ui/page-scroll-layout'
import {
  FileText,
  GitBranch,
  Calendar,
  Power,
  Pencil,
  ChevronRight,
  Trash2,
} from 'lucide-react'
import ConfirmModal from '@/components/ui/confirm-modal'

function BranchCard({ branch, onToggle, onEdit, onDelete, isUpdating, onNavigate, t }) {
  const active = branch.is_active
  return (
    <motion.div
      layout
      variants={itemVariants}
      role="button"
      tabIndex={0}
      onClick={() => onNavigate(branch.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onNavigate(branch.id)
        }
      }}
      className={`
        group relative rounded-xl border p-4 md:p-5 text-left w-full transition-all duration-200
        cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500/80 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900
        ${active
          ? 'border-zinc-200/90 dark:border-zinc-700/80 bg-white dark:bg-zinc-900/60 shadow-sm hover:border-zinc-300 dark:hover:border-zinc-800/50 hover:shadow-md'
          : 'border-zinc-200/60 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-950/40 opacity-90 hover:opacity-100'
        }
      `}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1">
            <GitBranch
              className={`w-4 h-4 shrink-0 ${active ? 'text-zinc-700' : 'text-zinc-400'}`}
              strokeWidth={1.8}
            />
            <h3 className={`text-[15px] font-semibold truncate ${active ? 'text-zinc-900 dark:text-zinc-100' : 'text-zinc-500 dark:text-zinc-400'}`}>
              {branch.name}
            </h3>
            <span
              className={`
                text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded
                ${active
                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20'
                  : 'bg-zinc-200/80 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-500 border border-zinc-300/50 dark:border-zinc-700'
                }
              `}
            >
              {active ? (t('active') || 'Active') : (t('inactive') || 'Inactive')}
            </span>
          </div>
          {branch.description && (
            <p className="text-[12px] text-zinc-500 dark:text-zinc-500 line-clamp-2 mb-2">{branch.description}</p>
          )}
          <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 dark:text-zinc-500">
            <Calendar className="w-3.5 h-3.5" strokeWidth={1.8} />
            {branch.created_at
              ? new Date(branch.created_at).toLocaleDateString(undefined, { dateStyle: 'medium' })
              : '—'}
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-zinc-300 dark:text-zinc-600 group-hover:text-zinc-500 shrink-0 mt-0.5" strokeWidth={1.8} />
      </div>

      <div className="flex flex-wrap items-center gap-2 mt-4 pt-4 border-t border-zinc-100/90 dark:border-zinc-800/80">
        <button
          type="button"
          disabled={!active}
          onClick={(e) => {
            e.stopPropagation()
            if (active) onNavigate(branch.id)
          }}
          className={`
            inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-all
            ${active
              ? 'bg-zinc-800 hover:bg-zinc-700 text-white shadow-sm'
              : 'bg-zinc-200/90 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-600 cursor-not-allowed opacity-80'
            }
          `}
        >
          <FileText className="w-3.5 h-3.5" strokeWidth={2} />
          {t('documents') || 'Documents'}
        </button>
        <button
          type="button"
          disabled={isUpdating}
          onClick={(e) => {
            e.stopPropagation()
            onEdit(branch)
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800/70 disabled:opacity-50"
        >
          <Pencil className="w-3.5 h-3.5" strokeWidth={2} />
          {t('edit') || 'Edit'}
        </button>
        <button
          type="button"
          disabled={isUpdating}
          onClick={(e) => {
            e.stopPropagation()
            onToggle(branch)
          }}
          className={`
            inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold border transition-all
            border-zinc-200 dark:border-zinc-700
            ${active
              ? 'text-zinc-600 dark:text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-900/30'
              : 'text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/20'
            }
            disabled:opacity-50
          `}
        >
          <Power className="w-3.5 h-3.5" strokeWidth={2} />
          {active ? (t('deactivate') || 'Deactivate') : (t('activate') || 'Activate')}
        </button>
        <button
          type="button"
          disabled={isUpdating}
          onClick={(e) => {
            e.stopPropagation()
            onDelete(branch)
          }}
          className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-red-600 border border-red-200 hover:bg-red-50 disabled:opacity-50"
          title={t('delete') || 'Delete'}
          aria-label={`${t('delete') || 'Delete'} ${branch.name}`}
        >
          <Trash2 className="w-4 h-4" strokeWidth={1.8} />
        </button>
      </div>
    </motion.div>
  )
}

function SectionTitle({ icon: Icon, title, count }) {
  return (
    <div className="flex items-center gap-2 mb-4">
      <Icon className="w-4 h-4 text-zinc-700" strokeWidth={1.8} />
      <h2 className="text-[14px] font-semibold text-zinc-900 dark:text-zinc-100">{title}</h2>
      <span className="text-[12px] font-medium text-zinc-400 tabular-nums">({count})</span>
    </div>
  )
}

export default function BranchesPage() {
  const { t } = useTranslation()
  const router = useRouter()
  const { data, isLoading } = useGetBranchesQuery()
  const [createBranch, { isLoading: isCreating }] = useCreateBranchMutation()
  const [updateBranch, { isLoading: isUpdating }] = useUpdateBranchMutation()
  const [deleteBranch, { isLoading: isDeleting }] = useDeleteBranchMutation()

  const [showForm, setShowForm] = useState(false)
  const [showEditForm, setShowEditForm] = useState(false)
  const [editingBranchId, setEditingBranchId] = useState(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [systemPrompt, setSystemPrompt] = useState('')
  const [editName, setEditName] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editSystemPrompt, setEditSystemPrompt] = useState('')
  const [error, setError] = useState('')
  const [branchToDelete, setBranchToDelete] = useState(null)

  const branches = useMemo(() => data?.branches ?? [], [data])
  const activeBranches = useMemo(() => branches.filter((b) => b.is_active), [branches])
  const inactiveBranches = useMemo(() => branches.filter((b) => !b.is_active), [branches])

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
        system_prompt: systemPrompt.trim() || null,
      }).unwrap()
      setName('')
      setDescription('')
      setSystemPrompt('')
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

  const onDelete = async (branch) => {
    if (!branch) return
    try {
      await deleteBranch(branch.id).unwrap()
      setBranchToDelete(null)
    } catch (err) {
      setError(err?.data?.detail || t('failedToUpdateBranch') || 'Failed to delete branch')
    }
  }

  const onOpenEdit = (branch) => {
    setError('')
    setEditingBranchId(branch.id)
    setEditName(branch.name || '')
    setEditDescription(branch.description || '')
    setEditSystemPrompt(branch.system_prompt || '')
    setShowEditForm(true)
  }

  const onSaveEdit = async (e) => {
    e.preventDefault()
    setError('')
    if (!editingBranchId) return
    if (!editName.trim()) {
      setError(t('nameRequired') || 'Name is required')
      return
    }
    try {
      await updateBranch({
        id: editingBranchId,
        name: editName.trim(),
        description: editDescription.trim() || null,
        system_prompt: editSystemPrompt.trim() || null,
      }).unwrap()
      setShowEditForm(false)
      setEditingBranchId(null)
      setEditName('')
      setEditDescription('')
      setEditSystemPrompt('')
    } catch (_err) {
      setError(t('failedToUpdateBranch') || 'Failed to update branch')
    }
  }

  const goBranch = (id) => {
    router.push(`/admin/branches/${id}`)
  }

  return (
    <PageWrapper className="h-full min-h-0 flex flex-col">
      <PageScrollLayout
        header={(
          <div className="mb-6 flex items-center justify-between gap-3">
            <div>
              <h1 className="text-xl md:text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
                {t('branches') || 'Branches'}
              </h1>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                {activeBranches.length} active · {inactiveBranches.length} inactive · {branches.length} {t('total') || 'total'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="px-3.5 py-2 rounded-xl text-sm font-semibold bg-zinc-900 text-white dark:bg-zinc-800 dark:text-white hover:bg-zinc-800 dark:hover:bg-zinc-700 shadow-sm"
            >
              {t('newBranch') || 'New branch'}
            </button>
          </div>
        )}
      >
        {error && (
          <p className="text-sm text-red-500 mb-4">{error}</p>
        )}

        {showForm && (
          <form onSubmit={onCreate} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 mb-6 shadow-sm">
            <p className="text-[13px] font-semibold text-zinc-900 dark:text-zinc-100 mb-3">{t('newBranch') || 'New branch'}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('name') || 'Name'}
                className="w-full px-3 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950/50 text-zinc-900 dark:text-zinc-100 placeholder-zinc-400"
              />
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t('description') || 'Description'}
                className="w-full px-3 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950/50 text-zinc-900 dark:text-zinc-100 placeholder-zinc-400"
              />
            </div>
            <div className="mt-3">
              <label className="block text-[12px] font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">
                System Prompt (AI Instructions)
              </label>
              <textarea
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                placeholder="Enter custom AI instructions for all tenants in this branch..."
                rows={4}
                className="w-full px-3 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950/50 text-zinc-900 dark:text-zinc-100 placeholder-zinc-400"
              />
            </div>
            <div className="flex gap-2 mt-4">
              <button
                type="submit"
                disabled={isCreating}
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 disabled:opacity-50"
              >
                {t('save') || 'Save'}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 rounded-lg text-sm font-medium border border-zinc-200 dark:border-zinc-700"
              >
                {t('cancel') || 'Cancel'}
              </button>
            </div>
          </form>
        )}

        {showEditForm && (
          <form onSubmit={onSaveEdit} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 mb-6 shadow-sm">
            <p className="text-[13px] font-semibold text-zinc-900 dark:text-zinc-100 mb-3">{t('editBranch') || 'Edit branch'}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder={t('name') || 'Name'}
                className="w-full px-3 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950/50 text-zinc-900 dark:text-zinc-100 placeholder-zinc-400"
              />
              <input
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                placeholder={t('description') || 'Description'}
                className="w-full px-3 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950/50 text-zinc-900 dark:text-zinc-100 placeholder-zinc-400"
              />
            </div>
            <div className="mt-3">
              <label className="block text-[12px] font-medium text-zinc-600 dark:text-zinc-300 mb-1.5">
                System Prompt (AI Instructions)
              </label>
              <textarea
                value={editSystemPrompt}
                onChange={(e) => setEditSystemPrompt(e.target.value)}
                placeholder="Enter custom AI instructions for all tenants in this branch..."
                rows={4}
                className="w-full px-3 py-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950/50 text-zinc-900 dark:text-zinc-100 placeholder-zinc-400"
              />
            </div>
            <div className="flex gap-2 mt-4">
              <button
                type="submit"
                disabled={isUpdating}
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 disabled:opacity-50"
              >
                {t('save') || 'Save'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowEditForm(false)
                  setEditingBranchId(null)
                }}
                className="px-4 py-2 rounded-lg text-sm font-medium border border-zinc-200 dark:border-zinc-700"
              >
                {t('cancel') || 'Cancel'}
              </button>
            </div>
          </form>
        )}

        {isLoading && (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <LumaSpin size="sm" />
            <span className="text-[12px] text-zinc-400">{t('loadingBranches')}</span>
          </div>
        )}

        {!isLoading && (
          <div className="space-y-10">
            <section>
              <SectionTitle icon={GitBranch} title={t('activeBranches') || 'Active branches'} count={activeBranches.length} />
              {activeBranches.length === 0 ? (
                <p className="text-[13px] text-zinc-400 py-6 px-4 rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/20">
                  {t('noActiveBranchesEmpty')}
                </p>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {activeBranches.map((branch) => (
                    <BranchCard
                      key={branch.id}
                      branch={branch}
                      onToggle={onToggle}
                      onEdit={onOpenEdit}
                      onDelete={setBranchToDelete}
                      isUpdating={isUpdating || isDeleting}
                      onNavigate={goBranch}
                      t={t}
                    />
                  ))}
                </div>
              )}
            </section>

            <section>
              <SectionTitle icon={GitBranch} title={t('inactiveBranches') || 'Inactive branches'} count={inactiveBranches.length} />
              {inactiveBranches.length === 0 ? (
                <p className="text-[13px] text-zinc-400 py-6 px-4 rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 bg-zinc-50/30 dark:bg-zinc-950/10">
                  {t('noInactiveBranchesEmpty')}
                </p>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {inactiveBranches.map((branch) => (
                    <BranchCard
                      key={branch.id}
                      branch={branch}
                      onToggle={onToggle}
                      onEdit={onOpenEdit}
                      onDelete={setBranchToDelete}
                      isUpdating={isUpdating || isDeleting}
                      onNavigate={goBranch}
                      t={t}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
        <ConfirmModal
          open={!!branchToDelete}
          title={t('delete') || 'Delete'}
          description={
            branchToDelete
              ? `Delete branch "${branchToDelete.name}"? This cannot be undone and only works if no tenant is assigned to it.`
              : ''
          }
          confirmLabel={t('delete') || 'Delete'}
          isLoading={isDeleting}
          onConfirm={() => onDelete(branchToDelete)}
          onCancel={() => setBranchToDelete(null)}
        />
      </PageScrollLayout>
    </PageWrapper>
  )
}
