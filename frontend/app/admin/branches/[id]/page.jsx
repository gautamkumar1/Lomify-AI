'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useParams } from 'next/navigation'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import {
  ArrowLeft,
  GitBranch,
  Building2,
  Users,
  Calendar,
  Activity,
  Bot,
  Pencil,
  Check,
  X,
  Sparkles,
} from 'lucide-react'
import { PageWrapper, itemVariants } from '@/components/ui/page-wrapper'
import { PageScrollLayout } from '@/components/ui/page-scroll-layout'
import { useGetBranchDetailQuery, useUpdateBranchMutation } from '@/lib/ApiSlice'
import { LumaSpin } from '@/components/ui/luma-spin'
import BranchDocumentsPanel from '@/components/admin/BranchDocumentsPanel'

function StatMini({ label, value, icon: Icon }) {
  return (
    <motion.div
      variants={itemVariants}
      className="rounded-xl border border-zinc-200/80 dark:border-zinc-800/60 bg-white dark:bg-zinc-900/50 p-4 shadow-sm"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">{label}</p>
        <div className="w-8 h-8 rounded-lg bg-orange-50 dark:bg-orange-950/30 flex items-center justify-center">
          <Icon className="w-4 h-4 text-orange-600 dark:text-orange-400" strokeWidth={1.8} />
        </div>
      </div>
      <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mt-2 tabular-nums">{value}</p>
    </motion.div>
  )
}

function SystemPromptPanel({ branch }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [saveError, setSaveError] = useState('')
  const [updateBranch, { isLoading: isSaving }] = useUpdateBranchMutation()

  const openEdit = () => {
    setSaveError('')
    setDraft(branch.system_prompt || '')
    setEditing(true)
  }

  const cancelEdit = () => {
    setEditing(false)
    setSaveError('')
  }

  const saveEdit = async () => {
    setSaveError('')
    try {
      await updateBranch({
        id: branch.id,
        system_prompt: draft.trim() || null,
      }).unwrap()
      setEditing(false)
    } catch (_err) {
      setSaveError('Failed to save. Please try again.')
    }
  }

  const hasPrompt = branch.system_prompt && branch.system_prompt.trim().length > 0

  return (
    <motion.div
      variants={itemVariants}
      className="rounded-xl border border-zinc-200/80 dark:border-zinc-800/60 bg-white dark:bg-zinc-900/50 shadow-sm overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-zinc-100 dark:border-zinc-800/80">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-orange-50 dark:bg-orange-950/30 flex items-center justify-center shrink-0">
            <Bot className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" strokeWidth={1.8} />
          </div>
          <div>
            <p className="text-[13px] font-semibold text-zinc-900 dark:text-zinc-100 leading-none">
              AI System Prompt
            </p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
              Inherited by all tenants in this branch
            </p>
          </div>
        </div>
        {!editing && (
          <button
            type="button"
            onClick={openEdit}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800/70 transition-colors"
          >
            <Pencil className="w-3.5 h-3.5" strokeWidth={2} />
            {hasPrompt ? 'Edit' : 'Add'}
          </button>
        )}
      </div>

      {/* Body */}
      <div className="px-5 py-4">
        {!editing ? (
          hasPrompt ? (
            <div className="relative group">
              <div className="flex items-start gap-2 mb-2">
                <Sparkles className="w-3.5 h-3.5 text-orange-400 shrink-0 mt-0.5" strokeWidth={1.8} />
                <span className="text-[11px] font-medium text-orange-600 dark:text-orange-400 uppercase tracking-wide">
                  Active prompt
                </span>
              </div>
              <pre className="whitespace-pre-wrap text-[13px] leading-relaxed text-zinc-700 dark:text-zinc-300 font-sans bg-zinc-50 dark:bg-zinc-950/50 rounded-lg px-4 py-3 border border-zinc-100 dark:border-zinc-800 max-h-52 overflow-y-auto">
                {branch.system_prompt}
              </pre>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 gap-3 text-center">
              <div className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-zinc-800/60 flex items-center justify-center">
                <Bot className="w-5 h-5 text-zinc-400 dark:text-zinc-500" strokeWidth={1.5} />
              </div>
              <div>
                <p className="text-[13px] font-medium text-zinc-600 dark:text-zinc-400">No AI instructions set</p>
                <p className="text-[12px] text-zinc-400 dark:text-zinc-500 mt-0.5 max-w-xs">
                  Add a system prompt to customise the AI persona for all tenants in this branch.
                </p>
              </div>
              <button
                type="button"
                onClick={openEdit}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[12px] font-semibold bg-orange-600 hover:bg-orange-500 text-white shadow-sm transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" strokeWidth={2} />
                Add AI instructions
              </button>
            </div>
          )
        ) : (
          <div className="space-y-3">
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Enter custom AI instructions for all tenants in this branch…&#10;&#10;Example: You are a helpful assistant for [Company Name]. Always respond formally and prioritise accuracy over brevity."
              rows={7}
              autoFocus
              className="w-full px-3.5 py-3 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950/60 text-[13px] text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-600 resize-y focus:outline-none focus:ring-2 focus:ring-orange-400/50 focus:border-orange-400 dark:focus:border-orange-500 transition-colors leading-relaxed"
            />
            {saveError && (
              <p className="text-[12px] text-red-500">{saveError}</p>
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={saveEdit}
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[12px] font-semibold bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50 transition-colors shadow-sm"
              >
                {isSaving ? (
                  <LumaSpin size="xs" />
                ) : (
                  <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                )}
                {isSaving ? 'Saving…' : 'Save'}
              </button>
              <button
                type="button"
                onClick={cancelEdit}
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[12px] font-medium border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/70 disabled:opacity-50 transition-colors"
              >
                <X className="w-3.5 h-3.5" strokeWidth={2} />
                Cancel
              </button>
              {draft.trim().length > 0 && (
                <span className="ml-auto text-[11px] text-zinc-400 tabular-nums">
                  {draft.trim().length} chars
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  )
}

export default function BranchDetailPage() {
  const { t } = useTranslation()
  const params = useParams()
  const branchId = params?.id

  const { data, isLoading, isError } = useGetBranchDetailQuery(branchId, { skip: !branchId })

  const branch = data?.branch
  const inactive = branch && !branch.is_active

  return (
    <PageWrapper className="h-full min-h-0 flex flex-col">
      <PageScrollLayout>
        <div className="space-y-5 pb-10">
          <Link
            href="/admin/branches"
            className="inline-flex items-center gap-2 text-[13px] font-medium text-zinc-500 hover:text-orange-600 dark:hover:text-orange-400 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={2} />
            {t('branches') || 'Branches'}
          </Link>

          {isLoading && (
            <div className="flex items-center gap-3 py-8">
              <LumaSpin size="sm" />
              <span className="text-[13px] text-zinc-400">{t('loadingBranchDetail')}</span>
            </div>
          )}

          {isError && !isLoading && (
            <p className="text-[13px] text-red-500">{t('branchLoadError')}</p>
          )}

          {branch && !isLoading && (
            <>
              <motion.div variants={itemVariants} className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span
                      className={`
                        inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wide
                        ${branch.is_active
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                          : 'bg-zinc-200/80 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 border border-zinc-300/80 dark:border-zinc-700'
                        }
                      `}
                    >
                      <Activity className="w-3 h-3" strokeWidth={2} />
                      {branch.is_active ? (t('active') || 'Active') : (t('inactive') || 'Inactive')}
                    </span>
                  </div>
                  <h1 className="text-[22px] md:text-[24px] font-bold text-zinc-900 dark:text-zinc-100 tracking-tight flex items-center gap-2">
                    <GitBranch className="w-6 h-6 text-orange-500 shrink-0" strokeWidth={1.8} />
                    {branch.name}
                  </h1>
                  {branch.description && (
                    <p className="text-[13px] text-zinc-500 dark:text-zinc-400 mt-2 max-w-2xl">{branch.description}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-3 text-[12px] text-zinc-500 dark:text-zinc-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" strokeWidth={1.8} />
                      {branch.created_at
                        ? new Date(branch.created_at).toLocaleString(undefined, {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })
                        : '—'}
                    </span>
                  </div>
                </div>
              </motion.div>

              <div className="space-y-6 mt-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <StatMini
                    label={t('tenantsInBranch')}
                    value={data.tenant_count}
                    icon={Building2}
                  />
                  <StatMini
                    label={t('users') || 'Users'}
                    value={data.user_count}
                    icon={Users}
                  />
                </div>

                <SystemPromptPanel branch={branch} />

                <BranchDocumentsPanel branchId={branchId} disabled={!!inactive} />
              </div>
            </>
          )}
        </div>
      </PageScrollLayout>
    </PageWrapper>
  )
}
