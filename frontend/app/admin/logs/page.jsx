'use client'

import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useGetAuditLogsQuery } from '@/lib/ApiSlice'
import { PageWrapper, itemVariants } from '@/components/ui/page-wrapper'
import { PageScrollLayout } from '@/components/ui/page-scroll-layout'
import { LumaSpin } from '@/components/ui/luma-spin'
import { motion } from 'framer-motion'

export default function AuditLogsPage() {
  const { t } = useTranslation()
  const [actionFilter, setActionFilter] = useState('')
  const [outcomeFilter, setOutcomeFilter] = useState('')

  const { data, isLoading, isError } = useGetAuditLogsQuery({ limit: 100 })
  const logs = data?.logs ?? []

  const actionOptions = useMemo(
    () => [...new Set(logs.map((log) => log.action).filter(Boolean))],
    [logs]
  )

  const filteredLogs = useMemo(
    () =>
      logs.filter((log) => {
        const byAction = !actionFilter || log.action === actionFilter
        const byOutcome = !outcomeFilter || String(log.outcome || '').toLowerCase() === outcomeFilter
        return byAction && byOutcome
      }),
    [logs, actionFilter, outcomeFilter]
  )

  const header = (
    <motion.div variants={itemVariants} className="mb-2">
      <h1 className="text-xl md:text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
        {t('auditLogs')}
      </h1>
      <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">{t('auditLogsSubtitle')}</p>
      <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1 tabular-nums">
        {t('auditLogRowCount', { count: filteredLogs.length })}
      </p>
    </motion.div>
  )

  return (
    <PageWrapper className="h-full min-h-0 flex flex-col">
      <PageScrollLayout header={header}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4 shrink-0">
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-transparent text-zinc-900 dark:text-zinc-100"
          >
            <option value="">{t('allActions')}</option>
            {actionOptions.map((action) => (
              <option key={action} value={action}>
                {action}
              </option>
            ))}
          </select>

          <select
            value={outcomeFilter}
            onChange={(e) => setOutcomeFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-transparent text-zinc-900 dark:text-zinc-100"
          >
            <option value="">{t('allOutcomes')}</option>
            <option value="success">{t('successOutcome')}</option>
            <option value="failure">{t('failureOutcome')}</option>
          </select>
        </div>

        {isLoading && (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <LumaSpin size="sm" />
            <span className="text-[13px] text-zinc-400">{t('loadingAuditLogs')}</span>
          </div>
        )}

        {isError && !isLoading && (
          <p className="text-sm text-red-500 py-6">{t('failedAuditLogs')}</p>
        )}

        {!isLoading && !isError && (
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden min-h-0 flex flex-col">
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[1100px]">
                <thead className="bg-zinc-50 dark:bg-zinc-800/95 border-b border-zinc-200 dark:border-zinc-700">
                  <tr>
                    {['timestamp', 'action', 'outcome', 'actorId', 'tenantId', 'ip', 'details'].map((key) => (
                      <th
                        key={key}
                        className="text-left text-[11px] font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wide px-5 py-3"
                      >
                        {t(key)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {filteredLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                      <td className="px-5 py-3.5 text-zinc-500 dark:text-zinc-400">
                        {log.timestamp ? new Date(log.timestamp).toLocaleString() : '—'}
                      </td>
                      <td className="px-5 py-3.5 text-zinc-900 dark:text-zinc-100">{log.action || '—'}</td>
                      <td className="px-5 py-3.5 text-zinc-700 dark:text-zinc-300">{log.outcome || '—'}</td>
                      <td className="px-5 py-3.5 text-zinc-500 dark:text-zinc-400">{log.actor_id || '—'}</td>
                      <td className="px-5 py-3.5 text-zinc-500 dark:text-zinc-400">{log.tenant_id || '—'}</td>
                      <td className="px-5 py-3.5 text-zinc-500 dark:text-zinc-400">{log.ip || '—'}</td>
                      <td className="px-5 py-3.5 text-zinc-500 dark:text-zinc-400 max-w-[280px] truncate" title={log.details || ''}>
                        {log.details || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </PageScrollLayout>
    </PageWrapper>
  )
}
