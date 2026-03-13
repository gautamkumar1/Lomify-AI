'use client'

import { useState } from 'react'
import AdminShell from '@/components/AdminShell'

const JOBS = [
  { id: 'job_9f2k1',  type: 'document_parse',   tenant: 'Acme Corp',    status: 'running',  progress: 68, started: '2m ago',   duration: '2m 14s',  priority: 'high' },
  { id: 'job_3h7x2',  type: 'embedding_batch',  tenant: 'Globex Inc',   status: 'running',  progress: 34, started: '5m ago',   duration: '5m 01s',  priority: 'normal' },
  { id: 'job_1q8p3',  type: 'report_export',    tenant: 'Initech',      status: 'queued',   progress: 0,  started: '—',        duration: '—',       priority: 'low' },
  { id: 'job_4w5r4',  type: 'tenant_backup',    tenant: 'Umbrella Co',  status: 'queued',   progress: 0,  started: '—',        duration: '—',       priority: 'high' },
  { id: 'job_7t2y5',  type: 'model_fine_tune',  tenant: 'Soylent Corp', status: 'failed',   progress: 12, started: '18m ago',  duration: '4m 32s',  priority: 'normal' },
  { id: 'job_2m9s6',  type: 'document_parse',   tenant: 'Acme Corp',    status: 'completed',progress: 100,started: '22m ago',  duration: '1m 47s',  priority: 'normal' },
  { id: 'job_8k3d7',  type: 'embedding_batch',  tenant: 'Globex Inc',   status: 'completed',progress: 100,started: '31m ago',  duration: '8m 12s',  priority: 'high' },
  { id: 'job_5n6f8',  type: 'usage_sync',       tenant: 'All tenants',  status: 'completed',progress: 100,started: '1h ago',   duration: '0m 54s',  priority: 'low' },
]

const STATUS_CONFIG = {
  running:   { badge: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800',         dot: 'bg-blue-400' },
  queued:    { badge: 'bg-zinc-100 text-zinc-600 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700',           dot: 'bg-zinc-400' },
  failed:    { badge: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800',               dot: 'bg-red-400' },
  completed: { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800', dot: 'bg-emerald-400' },
}

const PRIORITY_STYLES = {
  high:   'text-red-500 dark:text-red-400',
  normal: 'text-gray-400 dark:text-zinc-500',
  low:    'text-gray-300 dark:text-zinc-600',
}

const JOB_TYPE_LABELS = {
  document_parse:  'Document Parse',
  embedding_batch: 'Embedding Batch',
  report_export:   'Report Export',
  tenant_backup:   'Tenant Backup',
  model_fine_tune: 'Model Fine-tune',
  usage_sync:      'Usage Sync',
}

const FILTERS = ['all', 'running', 'queued', 'failed', 'completed']

export default function JobQueuePage() {
  const [filter, setFilter] = useState('all')

  const filtered = JOBS.filter(j => filter === 'all' || j.status === filter)

  const running   = JOBS.filter(j => j.status === 'running').length
  const queued    = JOBS.filter(j => j.status === 'queued').length
  const failed    = JOBS.filter(j => j.status === 'failed').length
  const completed = JOBS.filter(j => j.status === 'completed').length

  return (
      <AdminShell
        title="Job Queue"
        subtitle="Background tasks, batch processing, and scheduled workers"
        badge={`${running} running · ${queued} queued`}
        actions={
          <button className="flex items-center gap-2 px-3.5 py-1.5 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold rounded-lg hover:opacity-90 transition-opacity">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M6 1v10M1 6h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
            </svg>
            Trigger Job
          </button>
        }
      >
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {[
            { label: 'Running',   value: running,   color: 'text-blue-600 dark:text-blue-400' },
            { label: 'Queued',    value: queued,    color: 'text-zinc-600 dark:text-zinc-300' },
            { label: 'Failed',    value: failed,    color: 'text-red-600 dark:text-red-400' },
            { label: 'Completed', value: completed, color: 'text-emerald-600 dark:text-emerald-400' },
          ].map(s => (
            <div key={s.label} className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl px-4 py-3.5">
              <p className="text-xs text-gray-400 dark:text-zinc-500 mb-1">{s.label}</p>
              <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            </div>
          ))}
        </div>

        {/* Filter tabs */}
        <div className="flex items-center gap-1 mb-4 bg-gray-100 dark:bg-zinc-800 rounded-lg p-0.5 w-fit">
          {FILTERS.map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 text-xs font-medium capitalize rounded-md transition-all ${
                filter === f
                  ? 'bg-white dark:bg-zinc-700 text-gray-900 dark:text-zinc-100 shadow-sm'
                  : 'text-gray-500 dark:text-zinc-400 hover:text-gray-700 dark:hover:text-zinc-200'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        {/* Jobs table */}
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[700px]">
              <thead className="bg-gray-50 dark:bg-zinc-800/60 border-b border-gray-200 dark:border-zinc-700">
                <tr>
                  {['Job ID', 'Type', 'Tenant', 'Progress', 'Priority', 'Started', 'Duration', 'Status'].map(h => (
                    <th key={h} className="text-left text-[11px] font-semibold text-gray-400 dark:text-zinc-500 uppercase tracking-wide px-5 py-3">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-zinc-800">
                {filtered.map(job => {
                  const cfg = STATUS_CONFIG[job.status]
                  return (
                    <tr key={job.id} className="hover:bg-gray-50 dark:hover:bg-zinc-800/40 transition-colors">
                      <td className="px-5 py-3.5">
                        <span className="text-xs font-mono text-gray-400 dark:text-zinc-500">{job.id}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="text-sm font-medium text-gray-800 dark:text-zinc-200">{JOB_TYPE_LABELS[job.type]}</span>
                      </td>
                      <td className="px-5 py-3.5 text-sm text-gray-500 dark:text-zinc-400">{job.tenant}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="w-20 h-1.5 bg-gray-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                job.status === 'failed' ? 'bg-red-400' :
                                job.status === 'completed' ? 'bg-emerald-400' : 'bg-blue-400'
                              }`}
                              style={{ width: `${job.progress}%` }}
                            />
                          </div>
                          <span className="text-xs text-gray-400 dark:text-zinc-500 font-mono w-8">{job.progress}%</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={`text-xs font-semibold capitalize ${PRIORITY_STYLES[job.priority]}`}>
                          {job.priority}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-gray-400 dark:text-zinc-500">{job.started}</td>
                      <td className="px-5 py-3.5 text-xs font-mono text-gray-400 dark:text-zinc-500">{job.duration}</td>
                      <td className="px-5 py-3.5">
                        <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border capitalize ${cfg.badge}`}>
                          {job.status}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </AdminShell>
  )
}