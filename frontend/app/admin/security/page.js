'use client'

import { useState } from 'react'
import AdminShell from '@/components/AdminShell'

const AUDIT_EVENTS = [
  { ts: '14:41:03', actor: 'admin@lomex.ai',     action: 'Tenant plan upgraded',       target: 'Acme Corp → Enterprise',    ip: '82.130.44.12', risk: 'low' },
  { ts: '14:40:22', actor: 'system',              action: 'Failed payment — flagged',   target: 'Umbrella Co',               ip: '—',            risk: 'medium' },
  { ts: '14:38:55', actor: 'admin@lomex.ai',     action: 'Admin role assigned',         target: 'user uid_7Xk2 @ Initech',   ip: '82.130.44.12', risk: 'high' },
  { ts: '14:31:10', actor: 'api-key ak_9f2k',    action: 'API key rotated',             target: 'Globex Inc — prod key',     ip: '104.21.55.9',  risk: 'low' },
  { ts: '14:28:04', actor: 'support@lomex.ai',   action: 'Tenant data accessed',        target: 'Soylent Corp — read-only',  ip: '91.108.56.14', risk: 'medium' },
  { ts: '13:55:30', actor: 'admin@lomex.ai',     action: 'SSO config updated',          target: 'Acme Corp SAML',            ip: '82.130.44.12', risk: 'low' },
  { ts: '13:42:17', actor: 'system',              action: 'Brute-force IP blocked',     target: '185.220.101.47',            ip: '185.220.101.47',risk: 'high' },
  { ts: '13:20:44', actor: 'admin@lomex.ai',     action: 'User suspended',              target: 'uid_3Pk9 @ Umbrella Co',    ip: '82.130.44.12', risk: 'medium' },
]

const RISK_CONFIG = {
  low:    { badge: 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400', dot: 'bg-zinc-400' },
  medium: { badge: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', dot: 'bg-amber-400' },
  high:   { badge: 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400', dot: 'bg-red-400' },
}

const POLICY_ITEMS = [
  { label: 'MFA enforcement',       status: 'enabled',  detail: 'Required for all admin accounts' },
  { label: 'SSO-only login',        status: 'partial',  detail: '3 tenants still on password auth' },
  { label: 'API key rotation',      status: 'enabled',  detail: 'Auto-rotate every 90 days' },
  { label: 'IP allowlist',          status: 'disabled', detail: 'Not configured' },
  { label: 'Data encryption',       status: 'enabled',  detail: 'AES-256 at rest, TLS 1.3 in transit' },
  { label: 'Audit log retention',   status: 'enabled',  detail: '365 day retention' },
]

const POLICY_STATUS = {
  enabled:  'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800',
  partial:  'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800',
  disabled: 'bg-zinc-100 text-zinc-500 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700',
}

export default function SecurityPage() {
  const [riskFilter, setRiskFilter] = useState('all')

  const filtered = AUDIT_EVENTS.filter(e => riskFilter === 'all' || e.risk === riskFilter)
  const highCount   = AUDIT_EVENTS.filter(e => e.risk === 'high').length
  const mediumCount = AUDIT_EVENTS.filter(e => e.risk === 'medium').length

  return (
      <AdminShell
        title="Security"
        subtitle="Audit log, policy compliance, and threat monitoring"
        badge={highCount > 0 ? `${highCount} high-risk events` : 'No critical events'}
      >
        {/* Threat summary */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {[
            { label: 'High Risk Events',   value: highCount,   color: 'text-red-600 dark:text-red-400' },
            { label: 'Medium Risk',        value: mediumCount, color: 'text-amber-600 dark:text-amber-400' },
            { label: 'Blocked IPs',        value: 3,           color: 'text-gray-700 dark:text-zinc-300' },
            { label: 'Policy Violations',  value: 1,           color: 'text-gray-700 dark:text-zinc-300' },
          ].map(s => (
            <div key={s.label} className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl px-4 py-3.5">
              <p className="text-xs text-gray-400 dark:text-zinc-500 mb-1">{s.label}</p>
              <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

          {/* Audit log */}
          <div className="lg:col-span-2 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100 dark:border-zinc-800 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-zinc-100">Audit Log</h2>
              <div className="flex items-center gap-1 bg-gray-100 dark:bg-zinc-800 rounded-lg p-0.5">
                {['all', 'high', 'medium', 'low'].map(r => (
                  <button
                    key={r}
                    onClick={() => setRiskFilter(r)}
                    className={`px-2.5 py-1 text-[11px] font-medium capitalize rounded-md transition-all ${
                      riskFilter === r
                        ? 'bg-white dark:bg-zinc-700 text-gray-900 dark:text-zinc-100 shadow-sm'
                        : 'text-gray-500 dark:text-zinc-400'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
            <div className="divide-y divide-gray-100 dark:divide-zinc-800">
              {filtered.map((evt, i) => {
                const cfg = RISK_CONFIG[evt.risk]
                return (
                  <div key={i} className="flex items-start gap-3 px-5 py-3 hover:bg-gray-50 dark:hover:bg-zinc-800/40 transition-colors">
                    <span className="text-[11px] font-mono text-gray-400 dark:text-zinc-500 shrink-0 pt-0.5 w-12">{evt.ts}</span>
                    <span className={`mt-0.5 w-1.5 h-1.5 rounded-full shrink-0 ${cfg.dot}`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800 dark:text-zinc-200">{evt.action}</p>
                      <p className="text-[11px] text-gray-400 dark:text-zinc-500 mt-0.5">{evt.actor} → {evt.target}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[10px] font-mono text-gray-300 dark:text-zinc-600 hidden md:block">{evt.ip}</span>
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full capitalize ${cfg.badge}`}>{evt.risk}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Policy panel */}
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100 dark:border-zinc-800">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-zinc-100">Security Policies</h2>
            </div>
            <div className="divide-y divide-gray-100 dark:divide-zinc-800">
              {POLICY_ITEMS.map(p => (
                <div key={p.label} className="px-5 py-3.5">
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-sm font-medium text-gray-800 dark:text-zinc-200">{p.label}</p>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border capitalize ${POLICY_STATUS[p.status]}`}>
                      {p.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-400 dark:text-zinc-500">{p.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </AdminShell>
  )
}