'use client'

import { useState } from 'react'
import AdminShell from '@/components/AdminShell'

const RANGES = ['7d', '30d', '90d']
const generateSparkline = (base, variance, points = 14) =>
  Array.from({ length: points }, (_, i) => base + Math.sin(i * 0.8) * variance + Math.random() * variance * 0.5)

const METRICS = [
  { label: 'Total Tokens',    value: '847.2M',  change: '+12.4%', up: true,  color: 'blue',   data: generateSparkline(60, 20) },
  { label: 'API Calls',       value: '3.24M',   change: '+8.1%',  up: true,  color: 'violet', data: generateSparkline(50, 25) },
  { label: 'Avg Latency',     value: '284ms',   change: '-6.3%',  up: false, color: 'emerald',data: generateSparkline(55, 15) },
  { label: 'Error Rate',      value: '0.12%',   change: '-0.04%', up: false, color: 'amber',  data: generateSparkline(40, 10) },
]

const COLOR_MAP = {
  blue:    { line: '#3b82f6', fill: 'rgba(59,130,246,0.1)',   badge: 'bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400' },
  violet:  { line: '#8b5cf6', fill: 'rgba(139,92,246,0.1)',   badge: 'bg-violet-50 text-violet-700 dark:bg-violet-900/20 dark:text-violet-400' },
  emerald: { line: '#10b981', fill: 'rgba(16,185,129,0.1)',   badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400' },
  amber:   { line: '#f59e0b', fill: 'rgba(245,158,11,0.1)',   badge: 'bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400' },
}

function Sparkline({ data, color }) {
  const w = 80, h = 32, pad = 2
  const min = Math.min(...data), max = Math.max(...data)
  const range = max - min || 1
  const pts = data.map((v, i) => [
    pad + (i / (data.length - 1)) * (w - pad * 2),
    pad + (1 - (v - min) / range) * (h - pad * 2),
  ])
  const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')
  const fillD = `${d} L${pts[pts.length-1][0].toFixed(1)},${h} L${pts[0][0].toFixed(1)},${h} Z`
  const { line, fill } = COLOR_MAP[color]
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <path d={fillD} fill={fill} />
      <path d={d} fill="none" stroke={line} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

const TOP_TENANTS = [
  { name: 'Acme Corp',      tokens: '142M', pct: 78 },
  { name: 'Globex Inc',     tokens: '98M',  pct: 54 },
  { name: 'Initech',        tokens: '76M',  pct: 42 },
  { name: 'Umbrella Co',    tokens: '54M',  pct: 30 },
  { name: 'Soylent Corp',   tokens: '31M',  pct: 17 },
]

const MODEL_USAGE = [
  { model: 'claude-sonnet-4',   calls: '1.82M', pct: 56, color: 'bg-blue-500' },
  { model: 'claude-opus-4',     calls: '890K',  pct: 27, color: 'bg-violet-500' },
  { model: 'claude-haiku-4',    calls: '530K',  pct: 17, color: 'bg-emerald-500' },
]

export default function AnalyticsPage() {
  const [range, setRange] = useState('30d')

  return (
      <AdminShell
        title="Usage Analytics"
        subtitle="Token consumption, API calls, and performance metrics across all tenants"
        badge="Last updated 2 min ago"
        actions={
          <div className="flex items-center gap-1 bg-gray-100 dark:bg-zinc-800 rounded-lg p-0.5">
            {RANGES.map(r => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
                  range === r
                    ? 'bg-white dark:bg-zinc-700 text-gray-900 dark:text-zinc-100 shadow-sm'
                    : 'text-gray-500 dark:text-zinc-400 hover:text-gray-700 dark:hover:text-zinc-200'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        }
      >
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
          {METRICS.map(m => (
            <div key={m.label} className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl px-4 py-4">
              <div className="flex items-start justify-between mb-3">
                <p className="text-xs text-gray-400 dark:text-zinc-500 font-medium">{m.label}</p>
                <Sparkline data={m.data} color={m.color} />
              </div>
              <p className="text-2xl font-bold text-gray-900 dark:text-zinc-100 mb-1">{m.value}</p>
              <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${COLOR_MAP[m.color].badge}`}>
                {m.up ? '↑' : '↓'} {m.change}
              </span>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

          {/* Top tenants by usage */}
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl p-5">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-zinc-100 mb-4">Top Tenants by Token Usage</h2>
            <div className="flex flex-col gap-3">
              {TOP_TENANTS.map((t, i) => (
                <div key={t.name}>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-gray-300 dark:text-zinc-600 w-4">{i + 1}</span>
                      <span className="text-sm font-medium text-gray-800 dark:text-zinc-200">{t.name}</span>
                    </div>
                    <span className="text-xs text-gray-500 dark:text-zinc-400 font-mono">{t.tokens}</span>
                  </div>
                  <div className="h-1.5 bg-gray-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-500 rounded-full transition-all duration-700"
                      style={{ width: `${t.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Model distribution */}
          <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl p-5">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-zinc-100 mb-4">Model Distribution</h2>
            <div className="flex flex-col gap-4">
              {MODEL_USAGE.map(m => (
                <div key={m.model}>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${m.color}`} />
                      <span className="text-sm font-mono text-gray-700 dark:text-zinc-300">{m.model}</span>
                    </div>
                    <span className="text-xs text-gray-500 dark:text-zinc-400">{m.calls} calls · {m.pct}%</span>
                  </div>
                  <div className="h-2 bg-gray-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${m.color} rounded-full transition-all duration-700`}
                      style={{ width: `${m.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 pt-4 border-t border-gray-100 dark:border-zinc-800 grid grid-cols-2 gap-3">
              {[
                { label: 'Avg tokens / call', value: '261' },
                { label: 'Peak RPS',           value: '847' },
                { label: 'Cache hit rate',     value: '34.2%' },
                { label: 'Avg queue depth',    value: '1.4' },
              ].map(s => (
                <div key={s.label}>
                  <p className="text-[11px] text-gray-400 dark:text-zinc-500">{s.label}</p>
                  <p className="text-sm font-semibold text-gray-800 dark:text-zinc-200 mt-0.5">{s.value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </AdminShell>
  )
}