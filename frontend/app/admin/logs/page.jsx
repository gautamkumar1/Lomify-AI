'use client'

import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useGetAuditLogsQuery } from '@/lib/ApiSlice'

export default function AuditLogsPage() {
  const { t } = useTranslation()
  const [actionFilter, setActionFilter] = useState('')
  const [outcomeFilter, setOutcomeFilter] = useState('')

  const { data, isLoading } = useGetAuditLogsQuery({ limit: 100 })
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

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-8 py-7 md:py-10">
      <div className="mb-7">
        <h1 className="text-xl md:text-2xl font-semibold text-gray-900 dark:text-zinc-100">{t('auditLogs') || 'Audit Logs'}</h1>
        <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">{filteredLogs.length} {t('rows') || 'rows'}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-zinc-700 bg-transparent text-gray-900 dark:text-zinc-100"
        >
          <option value="">{t('all') || 'all'} {t('actions') || 'actions'}</option>
          {actionOptions.map((action) => (
            <option key={action} value={action}>
              {action}
            </option>
          ))}
        </select>

        <select
          value={outcomeFilter}
          onChange={(e) => setOutcomeFilter(e.target.value)}
          className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-zinc-700 bg-transparent text-gray-900 dark:text-zinc-100"
        >
          <option value="">{t('all') || 'all'} {t('outcome') || 'outcomes'}</option>
          <option value="success">{t('success') || 'success'}</option>
          <option value="failure">{t('failure') || 'failure'}</option>
        </select>
      </div>

      <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[1100px]">
            <thead className="bg-gray-50 dark:bg-zinc-800/60 border-b border-gray-200 dark:border-zinc-700">
              <tr>
                {['timestamp', 'action', 'outcome', 'actorId', 'tenantId', 'ip', 'details'].map((key) => (
                  <th key={key} className="text-left text-[11px] font-semibold text-gray-400 dark:text-zinc-500 uppercase tracking-wide px-5 py-3">
                    {t(key) || key}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-zinc-800">
              {!isLoading &&
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50 dark:hover:bg-zinc-800/40">
                    <td className="px-5 py-3.5 text-gray-500 dark:text-zinc-400">
                      {log.timestamp ? new Date(log.timestamp).toLocaleString() : '-'}
                    </td>
                    <td className="px-5 py-3.5 text-gray-900 dark:text-zinc-100">{log.action || '-'}</td>
                    <td className="px-5 py-3.5 text-gray-700 dark:text-zinc-300">{log.outcome || '-'}</td>
                    <td className="px-5 py-3.5 text-gray-500 dark:text-zinc-400">{log.actor_id || '-'}</td>
                    <td className="px-5 py-3.5 text-gray-500 dark:text-zinc-400">{log.tenant_id || '-'}</td>
                    <td className="px-5 py-3.5 text-gray-500 dark:text-zinc-400">{log.ip || '-'}</td>
                    <td className="px-5 py-3.5 text-gray-500 dark:text-zinc-400">{log.details || '-'}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
