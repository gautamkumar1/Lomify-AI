'use client'
// components/documents/DocumentTable.jsx

import { useState } from 'react'
import Badge from '@/components/ui/Badge'
import { useI18n } from '@/lib/i18n'

export default function DocumentTable({ documents, onDelete }) {
  const { t } = useI18n()
  const [deletingId, setDeletingId] = useState(null)

  const handleDelete = (id) => {
    setDeletingId(id)
    setTimeout(() => {
      onDelete?.(id)
      setDeletingId(null)
    }, 150)
  }

  if (documents.length === 0) {
    return (
      <div className="text-center py-12 text-gray-400 text-sm">
        No documents found.
      </div>
    )
  }

  return (
    <div className="overflow-x-auto -mx-1">
      <table className="w-full text-sm min-w-[500px]">
        <thead>
          <tr className="border-b border-gray-200">
            {[t.name, t.status, t.chunks, t.size, t.uploaded, t.actions].map((h) => (
              <th key={h} className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wide pb-3 pr-4 last:pr-0 last:text-right">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {documents.map((doc) => (
            <tr key={doc.id} className={`group transition-colors hover:bg-gray-50 ${deletingId === doc.id ? 'opacity-40' : ''}`}>
              <td className="py-3 pr-4">
                <div className="flex items-center gap-2 min-w-0">
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="flex-shrink-0">
                    <path d="M3 1.5h5.5L11 4v8a1 1 0 01-1 1H3a1 1 0 01-1-1v-9.5a1 1 0 011-1z" stroke="#9CA3AF" strokeWidth="1.1"/>
                    <path d="M8.5 1.5V4H11" stroke="#9CA3AF" strokeWidth="1.1"/>
                  </svg>
                  <span className="font-mono text-xs text-gray-700 truncate max-w-[140px] md:max-w-[200px]">{doc.name}</span>
                </div>
              </td>
              <td className="py-3 pr-4">
                <Badge status={doc.status} label={t[doc.status] || doc.status} />
              </td>
              <td className="py-3 pr-4 text-gray-500 text-xs">
                {doc.chunks ?? <span className="text-gray-300">—</span>}
              </td>
              <td className="py-3 pr-4 text-gray-500 text-xs whitespace-nowrap">{doc.size}</td>
              <td className="py-3 pr-4 text-gray-400 text-xs whitespace-nowrap">{doc.uploaded}</td>
              <td className="py-3 text-right">
                <button
                  type="button"
                  onClick={() => handleDelete(doc.id)}
                  className="text-gray-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100 p-1 rounded"
                  title="Delete"
                >
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path d="M2 3.5h10M5 3.5V2h4v1.5M4.5 3.5v8a1 1 0 001 1h3a1 1 0 001-1v-8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                  </svg>
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
