'use client'

import AdminShell from "@/components/AdminShell"

const REGIONS = [
  {
    name: 'Azure Sweden Central',
    primary: true,
    status: 'healthy',
    nodes: 12,
    cpu: 42,
    mem: 67,
    services: ['API Gateway', 'Inference', 'Vector DB', 'Auth'],
  },
  {
    name: 'Azure West Europe',
    primary: false,
    status: 'healthy',
    nodes: 4,
    cpu: 18,
    mem: 31,
    services: ['Storage', 'Backup'],
  },
  {
    name: 'Azure East US',
    primary: false,
    status: 'standby',
    nodes: 0,
    cpu: 0,
    mem: 0,
    services: ['DR Standby'],
  },
]

const NODES = [
  { id: 'node-01', role: 'inference',  cpu: 78, mem: 82, status: 'healthy',  version: 'v2.4.1' },
  { id: 'node-02', role: 'inference',  cpu: 65, mem: 74, status: 'healthy',  version: 'v2.4.1' },
  { id: 'node-03', role: 'inference',  cpu: 71, mem: 69, status: 'healthy',  version: 'v2.4.1' },
  { id: 'node-04', role: 'api',        cpu: 22, mem: 41, status: 'healthy',  version: 'v2.4.1' },
  { id: 'node-05', role: 'api',        cpu: 19, mem: 38, status: 'healthy',  version: 'v2.4.1' },
  { id: 'node-06', role: 'vector-db',  cpu: 55, mem: 91, status: 'degraded', version: 'v2.4.0' },
  { id: 'node-07', role: 'storage',    cpu: 8,  mem: 22, status: 'healthy',  version: 'v2.4.1' },
  { id: 'node-08', role: 'scheduler',  cpu: 5,  mem: 18, status: 'healthy',  version: 'v2.4.1' },
]

const ROLE_COLORS = {
  inference: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  api:       'bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400',
  'vector-db':'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  storage:   'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  scheduler: 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400',
}

function MeterBar({ value, warn = 80 }) {
  const color = value >= warn ? 'bg-red-400' : value >= warn * 0.75 ? 'bg-amber-400' : 'bg-emerald-400'
  return (
    <div className="flex items-center gap-2">
      <div className="w-16 h-1.5 bg-gray-100 dark:bg-zinc-800 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${value}%` }} />
      </div>
      <span className={`text-xs font-mono ${value >= warn ? 'text-red-500 font-semibold' : 'text-gray-400 dark:text-zinc-500'}`}>{value}%</span>
    </div>
  )
}

export default function InfrastructurePage() {
  return (
      <AdminShell
        title="Infrastructure"
        subtitle="Nodes, regions, deployments, and cluster resource overview"
        actions={
          <button className="flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-gray-200 dark:border-zinc-700 text-gray-600 dark:text-zinc-300 bg-white dark:bg-zinc-900 hover:border-gray-300 transition-all">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M2 6a4 4 0 018 0M6 10V6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            Deploy Update
          </button>
        }
      >
        {/* Region cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          {REGIONS.map(r => (
            <div key={r.name} className={`bg-white dark:bg-zinc-900 border rounded-xl p-5 ${r.primary ? 'border-blue-200 dark:border-blue-800 ring-1 ring-blue-100 dark:ring-blue-900/30' : 'border-gray-200 dark:border-zinc-800'}`}>
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="flex items-center gap-2 mb-0.5">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-zinc-100">{r.name}</h3>
                    {r.primary && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">PRIMARY</span>}
                  </div>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {r.services.map(s => (
                      <span key={s} className="text-[10px] px-1.5 py-0.5 rounded bg-gray-100 dark:bg-zinc-800 text-gray-500 dark:text-zinc-400">{s}</span>
                    ))}
                  </div>
                </div>
                <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${
                  r.status === 'healthy' ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800' :
                  'bg-zinc-100 text-zinc-500 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700'
                } capitalize`}>{r.status}</span>
              </div>
              {r.nodes > 0 ? (
                <div className="mt-3 pt-3 border-t border-gray-100 dark:border-zinc-800 grid grid-cols-3 gap-2 text-center">
                  <div>
                    <p className="text-lg font-bold text-gray-900 dark:text-zinc-100">{r.nodes}</p>
                    <p className="text-[10px] text-gray-400 dark:text-zinc-500">nodes</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-gray-900 dark:text-zinc-100">{r.cpu}%</p>
                    <p className="text-[10px] text-gray-400 dark:text-zinc-500">CPU</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-gray-900 dark:text-zinc-100">{r.mem}%</p>
                    <p className="text-[10px] text-gray-400 dark:text-zinc-500">Memory</p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-gray-400 dark:text-zinc-500 mt-3 pt-3 border-t border-gray-100 dark:border-zinc-800">Standby — no active nodes</p>
              )}
            </div>
          ))}
        </div>

        {/* Node table */}
        <div className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-gray-100 dark:border-zinc-800 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-zinc-100">Nodes — Sweden Central</h2>
            <span className="text-xs text-gray-400 dark:text-zinc-500">{NODES.filter(n => n.status === 'healthy').length}/{NODES.length} healthy</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[600px]">
              <thead className="bg-gray-50 dark:bg-zinc-800/60 border-b border-gray-200 dark:border-zinc-700">
                <tr>
                  {['Node', 'Role', 'CPU', 'Memory', 'Version', 'Status'].map(h => (
                    <th key={h} className="text-left text-[11px] font-semibold text-gray-400 dark:text-zinc-500 uppercase tracking-wide px-5 py-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-zinc-800">
                {NODES.map(node => (
                  <tr key={node.id} className="hover:bg-gray-50 dark:hover:bg-zinc-800/40 transition-colors">
                    <td className="px-5 py-3.5 font-mono text-sm text-gray-700 dark:text-zinc-300">{node.id}</td>
                    <td className="px-5 py-3.5">
                      <span className={`text-[11px] font-medium px-2 py-0.5 rounded capitalize ${ROLE_COLORS[node.role] || ''}`}>{node.role}</span>
                    </td>
                    <td className="px-5 py-3.5"><MeterBar value={node.cpu} warn={85} /></td>
                    <td className="px-5 py-3.5"><MeterBar value={node.mem} warn={88} /></td>
                    <td className="px-5 py-3.5 text-xs font-mono text-gray-400 dark:text-zinc-500">{node.version}</td>
                    <td className="px-5 py-3.5">
                      <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border capitalize ${
                        node.status === 'healthy'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800'
                          : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800'
                      }`}>{node.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </AdminShell>
  )
}