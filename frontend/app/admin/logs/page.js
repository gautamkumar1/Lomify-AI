'use client'

import { useState } from 'react'
import AdminShell from '@/components/AdminShell'

const LEVELS = ['all', 'error', 'warn', 'info', 'debug']

const LOGS = [
  { ts: '14:41:03.221', level: 'error', service: 'billing',    msg: 'Stripe webhook signature verification failed — event id evt_3Px9K2', tenant: 'Umbrella Co' },
  { ts: '14:40:58.109', level: 'warn',  service: 'vector-db',  msg: 'Query latency exceeded threshold (340ms > 200ms)', tenant: 'Acme Corp' },
  { ts: '14:40:51.774', level: 'info',  service: 'api-gateway',msg: 'Rate limit window reset for tenant', tenant: 'Globex Inc' },
  { ts: '14:40:47.002', level: 'info',  service: 'auth',       msg: 'Admin token issued — session initiated from 82.130.44.12', tenant: 'System' },
  { ts: '14:40:39.560', level: 'debug', service: 'inference',  msg: 'Cache miss: recomputing KV for prompt hash a4f2b1c9', tenant: 'Initech' },
  { ts: '14:40:33.881', level: 'info',  service: 'api-gateway',msg: 'New tenant onboarded — plan: Enterprise', tenant: 'Soylent Corp' },
  { ts: '14:40:29.114', level: 'warn',  service: 'inference',  msg: 'Context window at 94% capacity for conversation ctx_887f', tenant: 'Acme Corp' },
  { ts: '14:40:22.007', level: 'error', service: 'billing',    msg: 'Payment method declined — invoice inv_4Kx7R2 outstanding', tenant: 'Umbrella Co' },
  { ts: '14:40:18.440', level: 'debug', service: 'vector-db',  msg: 'Index compaction started — estimated duration 4m', tenant: 'System' },
  { ts: '14:40:11.333', level: 'info',  service: 'api-gateway',msg: 'Deployment health check passed — all replicas responsive', tenant: 'System' },
  { ts: '14:40:04.915', level: 'info',  service: 'auth',       msg: 'Password reset flow completed for user uid_29Xk', tenant: 'Initech' },
  { ts: '14:39:58.102', level: 'warn',  service: 'inference',  msg: 'Retry attempt 2/3 for request req_bb91d due to upstream timeout', tenant: 'Globex Inc' },
]

const LEVEL_CONFIG = {
  error: { badge: 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400',         row: 'border-l-2 border-red-300 dark:border-red-700' },
  warn:  { badge: 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400', row: 'border-l-2 border-amber-300 dark:border-amber-700' },
  info:  { badge: 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400',     row: 'border-l-2 border-transparent' },
  debug: { badge: 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-500',        row: 'border-l-2 border-transparent' },
}

export default function LogsPage() {
  const [level, setLevel] = useState('all')
  const [search, setSearch] = useState('')
  const [follow, setFollow] = useState(true)

  const filtered = LOGS.filter(l =>
    (level === 'all' || l.level === level) &&
    (search === '' || l.msg.toLowerCase().includes(search.toLowerCase()) || l.service.includes(search.toLowerCase()))
  )

  return (
      <AdminShell
        title="Logs"
        subtitle="Real-time structured log stream across all services and tenants"
        badge="Live stream"
        actions={
          <button
            onClick={() => setFollow(f => !f)}
            className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-all ${
              follow
                ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border-transparent'
                : 'bg-white dark:bg-zinc-900 text-gray-600 dark:text-zinc-300 border-gray-200 dark:border-zinc-700 hover:border-gray-300'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${follow ? 'bg-emerald-400 animate-pulse' : 'bg-gray-400'}`} />
            {follow ? 'Following' : 'Paused'}
          </button>
        }
      >
        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="flex items-center gap-1 bg-gray-100 dark:bg-zinc-800 rounded-lg p-0.5">
            {LEVELS.map(l => (
              <button
                key={l}
                onClick={() => setLevel(l)}
                className={`px-3 py-1.5 text-xs font-medium capitalize rounded-md transition-all ${
                  level === l
                    ? 'bg-white dark:bg-zinc-700 text-gray-900 dark:text-zinc-100 shadow-sm'
                    : 'text-gray-500 dark:text-zinc-400 hover:text-gray-700 dark:hover:text-zinc-200'
                }`}
              >
                {l}
              </button>
            ))}
          </div>
          <div className="relative flex-1">
            <svg width="14" height="14" viewBox="0 0 15 15" fill="none" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
              <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.3"/>
              <path d="M9.5 9.5l3 3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
            </svg>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Filter by message or service…"
              className="w-full pl-9 pr-4 py-2 border border-gray-200 dark:border-zinc-700 rounded-lg text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900 focus:border-blue-300 dark:bg-zinc-900 dark:text-zinc-100 transition-all"
            />
          </div>
        </div>

        {/* Log stream — terminal feel */}
        <div className="bg-zinc-950 dark:bg-black rounded-xl border border-zinc-800 overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-2.5 border-b border-zinc-800">
            <div className="flex gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500/60" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500/60" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/60" />
            </div>
            <span className="text-[11px] font-mono text-zinc-500 ml-2">log stream — {filtered.length} entries</span>
          </div>
          <div className="overflow-x-auto max-h-[520px] overflow-y-auto">
            <div className="p-3 flex flex-col gap-0.5 min-w-[700px]">
              {filtered.map((log, i) => {
                const cfg = LEVEL_CONFIG[log.level]
                return (
                  <div key={i} className={`flex items-start gap-3 px-3 py-2 rounded-lg hover:bg-zinc-900 transition-colors ${cfg.row}`}>
                    <span className="text-[11px] font-mono text-zinc-500 shrink-0 pt-0.5 w-24">{log.ts}</span>
                    <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded shrink-0 ${cfg.badge}`}>
                      {log.level}
                    </span>
                    <span className="text-[11px] font-mono text-zinc-400 shrink-0 w-20">{log.service}</span>
                    <span className="text-[12px] font-mono text-zinc-200 flex-1 leading-relaxed">{log.msg}</span>
                    <span className="text-[10px] font-mono text-zinc-600 shrink-0 hidden lg:block">{log.tenant}</span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </AdminShell>
  )
}