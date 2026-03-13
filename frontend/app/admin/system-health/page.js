'use client'

import { useState, useEffect } from 'react'
import AdminShell from '@/components/AdminShell'

const SERVICES = [
  { name: 'API Gateway',       status: 'healthy',  uptime: '99.98%', latency: '12ms',  region: 'EU-West' },
  { name: 'Inference Engine',  status: 'healthy',  uptime: '99.95%', latency: '148ms', region: 'EU-West' },
  { name: 'Auth Service',      status: 'healthy',  uptime: '100%',   latency: '8ms',   region: 'Global' },
  { name: 'Vector Store',      status: 'degraded', uptime: '98.12%', latency: '340ms', region: 'EU-West' },
  { name: 'Document Parser',   status: 'healthy',  uptime: '99.89%', latency: '95ms',  region: 'EU-West' },
  { name: 'Storage Layer',     status: 'healthy',  uptime: '99.99%', latency: '4ms',   region: 'Global' },
  { name: 'Notification Hub',  status: 'healthy',  uptime: '99.71%', latency: '22ms',  region: 'EU-West' },
  { name: 'Billing Service',   status: 'incident', uptime: '97.40%', latency: '—',     region: 'EU-West' },
]

const STATUS_CONFIG = {
  healthy:  { dot: 'bg-emerald-400', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800', label: 'Healthy' },
  degraded: { dot: 'bg-amber-400',   badge: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800',           label: 'Degraded' },
  incident: { dot: 'bg-red-400',     badge: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800',                       label: 'Incident' },
}

const SYSTEM_METRICS = [
  { label: 'CPU Usage',    value: 42, unit: '%',   color: 'bg-blue-500',    warn: 80 },
  { label: 'Memory',       value: 67, unit: '%',   color: 'bg-violet-500',  warn: 85 },
  { label: 'Disk I/O',     value: 28, unit: '%',   color: 'bg-emerald-500', warn: 75 },
  { label: 'Network Out',  value: 55, unit: '%',   color: 'bg-amber-500',   warn: 90 },
]

const INCIDENTS = [
  { time: '14:32', sev: 'P2', title: 'Billing Service returning 503s', status: 'Investigating' },
  { time: '11:08', sev: 'P3', title: 'Vector Store elevated latency', status: 'Monitoring' },
  { time: 'Yesterday', sev: 'P2', title: 'Auth token refresh delays resolved', status: 'Resolved' },
]

function PulsingDot({ color }) {
  return (
    <span className="relative flex h-2 w-2">
      <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${color} opacity-60`} />
      <span className={`relative inline-flex rounded-full h-2 w-2 ${color}`} />
    </span>
  )
}

export default function SystemHealthPage() {
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 5000)
    return () => clearInterval(id)
  }, [])

  const healthyCount  = SERVICES.filter(s => s.status === 'healthy').length
  const degradedCount = SERVICES.filter(s => s.status === 'degraded').length
  const incidentCount = SERVICES.filter(s => s.status === 'incident').length

  return (
      <AdminShell
        title="System Health"
        subtitle="Real-time service status, infrastructure metrics, and active incidents"
        badge={`${healthyCount}/${SERVICES.length} operational`}
      >
        {/* Overall status banner */}
        {incidentCount > 0 ? (
          <div className="flex items-center gap-3 px-4 py-3 bg-red-50 dark:bg-red-900/15 border border-red-200 dark:border-red-800 rounded-xl mb-6">
            <PulsingDot color="bg-red-400" />
            <p className="text-sm font-medium text-red-700 dark:text-red-400">
              {incidentCount} active incident{incidentCount > 1 ? 's' : ''} — some services are affected
            </p>
          </div>
        ) : degradedCount > 0 ? (
          <div className="flex items-center gap-3 px-4 py-3 bg-amber-50 dark:bg-amber-900/15 border border-amber-200 dark:border-amber-800 rounded-xl mb-6">
            <PulsingDot color="bg-amber-400" />
            <p className="text-sm font-medium text-amber-700 dark:text-amber-400">
              {degradedCount} service{degradedCount > 1 ? 's' : ''} degraded — monitoring closely
            </p>
          </div>
        ) : (
          <div className="flex items-center gap-3 px-4 py-3 bg-emerald-50 dark:bg-emerald-900/15 border border-emerald-200 dark:border-emerald-800 rounded-xl mb-6">
            <PulsingDot color="bg-emerald-400" />
            <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">All systems operational</p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">

          {/* Services list */}
          <div className="lg:col-span-2 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100 dark:border-zinc-800">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-zinc-100">Services</h2>
            </div>
            <div className="divide-y divide-gray-100 dark:divide-zinc-800">
              {SERVICES.map(svc => {
                const cfg = STATUS_CONFIG[svc.status]
                return (
                  <div key={svc.name} className="flex items-center px-5 py-3 gap-4 hover:bg-gray-50 dark:hover:bg-zinc-800/40 transition-colors">
                    <PulsingDot color={cfg.dot} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800 dark:text-zinc-200">{svc.name}</p>
                      <p className="text-[11px] text-gray-400 dark:text-zinc-500">{svc.region}</p>
                    </div>
                    <span className="text-xs font-mono text-gray-400 dark:text-zinc-500 hidden sm:block">{svc.latency}</span>
                    <span className="text-xs font-mono text-gray-400 dark:text-zinc-500 hidden md:block">{svc.uptime}</span>
                    <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${cfg.badge}`}>
                      {cfg.label}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Right col */}
          <div className="flex flex-col gap-4">
            {/* Resource meters */}
            <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-zinc-100 mb-4">Infrastructure</h2>
              <div className="flex flex-col gap-4">
                {SYSTEM_METRICS.map(m => (
                  <div key={m.label}>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs text-gray-500 dark:text-zinc-400">{m.label}</span>
                      <span className={`text-xs font-semibold ${m.value >= m.warn ? 'text-red-500' : 'text-gray-700 dark:text-zinc-300'}`}>
                        {m.value}{m.unit}
                      </span>
                    </div>
                    <div className="h-1.5 bg-gray-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-1000 ${m.value >= m.warn ? 'bg-red-400' : m.color}`}
                        style={{ width: `${m.value}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Active incidents */}
            <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-zinc-100 mb-3">Incidents</h2>
              <div className="flex flex-col gap-3">
                {INCIDENTS.map((inc, i) => (
                  <div key={i} className="flex items-start gap-2.5">
                    <span className={`mt-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      inc.sev === 'P2' ? 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400' : 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400'
                    }`}>{inc.sev}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-gray-700 dark:text-zinc-300 leading-snug">{inc.title}</p>
                      <p className="text-[11px] text-gray-400 dark:text-zinc-500 mt-0.5">{inc.time} · {inc.status}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </AdminShell>
  )
}