'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import { ArrowLeft, GitBranch, Building2, Users, Calendar, Activity } from 'lucide-react'
import { PageWrapper, itemVariants } from '@/components/ui/page-wrapper'
import { PageScrollLayout } from '@/components/ui/page-scroll-layout'
import { useGetBranchDetailQuery } from '@/lib/ApiSlice'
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

export default function BranchDetailPage() {
  const { t } = useTranslation()
  const params = useParams()
  const branchId = params?.id

  const { data, isLoading, isError } = useGetBranchDetailQuery(branchId, { skip: !branchId })

  const branch = data?.branch
  const inactive = branch && !branch.is_active

  return (
    <PageWrapper className="h-full min-h-0 flex flex-col">
      <PageScrollLayout
        header={(
          <div className="space-y-5">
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
            )}
          </div>
        )}
      >
        {branch && !isLoading && (
          <div className="space-y-8">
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

            <BranchDocumentsPanel branchId={branchId} disabled={!!inactive} />
          </div>
        )}
      </PageScrollLayout>
    </PageWrapper>
  )
}
