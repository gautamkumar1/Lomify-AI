'use client'
// components/documents/DocumentTable.jsx

import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { DocumentIcon, RemoveIcon } from '@/Icons/Icons'

// API returns uppercase: 'READY' | 'PENDING' | 'PROCESSING' | 'FAILED'
const STATUS_STYLES = {
  READY:      'bg-emerald-50 text-emerald-600',
  PENDING:    'bg-amber-50  text-amber-600',
  PROCESSING: 'bg-sky-50    text-sky-600',
  FAILED:     'bg-red-50    text-red-500',
}

function StatusBadge({ status }) {
  const isInProgress = status === 'PENDING' || status === 'PROCESSING'
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10.5px] font-semibold capitalize ${STATUS_STYLES[status] ?? 'bg-zinc-100 text-zinc-500'}`}>
      {isInProgress && (
        <span className="inline-block w-2.5 h-2.5 rounded-full border-2 border-current border-t-transparent animate-spin" aria-hidden />
      )}
      {status?.toLowerCase() ?? '—'}
    </span>
  )
}

// Shorten content_type for display: "image/jpeg" → "JPEG", "application/pdf" → "PDF"
function shortType(contentType) {
  if (!contentType) return '—'
  const part = contentType.split('/').pop()
  return part
    .replace('vnd.openxmlformats-officedocument.wordprocessingml.document', 'DOCX')
    .replace('vnd.ms-excel', 'XLS')
    .toUpperCase()
    .slice(0, 8)
}

export default function DocumentTable({ documents, onDelete }) {
  const { t } = useTranslation()
  const [deletingId, setDeletingId] = useState(null)

  const handleDelete = (id) => {
    setDeletingId(id)
    setTimeout(() => { onDelete?.(id); setDeletingId(null) }, 150)
  }

  if (documents.length === 0) {
    return (
      <div className="text-center py-12 text-gray-400 text-sm">
        {t('no_documents_found') || 'No documents found.'}
      </div>
    )
  }

  return (
    <div className="overflow-x-auto -mx-1">
      <table className="w-full text-sm min-w-[500px]">
        <thead>
          <tr className="border-b border-gray-200">
            {[t('name'), t('status'), t('chunks'), t('type'), t('uploaded'), t('actions')].map((h) => (
              <th key={h} className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wide pb-3 pr-4 last:pr-0 last:text-right">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {documents.map((doc) => (
            <tr
              key={doc.id}
              className={`group transition-colors hover:bg-gray-50 ${deletingId === doc.id ? 'opacity-40' : ''}`}
            >
              {/* Name */}
              <td className="py-3 pr-4">
                <div className="flex items-center gap-2 min-w-0">
                  <DocumentIcon />
                  <span className="font-mono text-xs text-gray-700 truncate max-w-[140px] md:max-w-[220px]">
                    {doc.name}
                  </span>
                </div>
              </td>

              {/* Status */}
              <td className="py-3 pr-4">
                <StatusBadge status={doc.status} />
              </td>

              {/* Chunks */}
              <td className="py-3 pr-4 text-gray-500 text-xs">
                {doc.chunks != null ? doc.chunks : <span className="text-gray-300">—</span>}
              </td>

              {/* Type (content_type shortened) */}
              <td className="py-3 pr-4 text-gray-400 text-xs whitespace-nowrap font-mono">
                {shortType(doc.size)}
              </td>

              {/* Uploaded */}
              <td className="py-3 pr-4 text-gray-400 text-xs whitespace-nowrap">
                {doc.uploaded}
              </td>

              {/* Delete */}
              <td className="py-3 text-right">
                <button
                  type="button"
                  onClick={() => handleDelete(doc.id)}
                  className="text-gray-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100 p-1 rounded"
                  title="Delete"
                >
                  <RemoveIcon />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}