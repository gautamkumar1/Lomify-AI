'use client'
// components/documents/DocumentTable.jsx

import { useState, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { DocumentIcon } from '@/Icons/Icons'
import {
  Trash2, ChevronsUpDown, ChevronUp, ChevronDown,
  CheckSquare, Square, FileText, Upload, AlertTriangle,
  X, Check,
} from 'lucide-react'

// ─────────────────────────────────────────────
// Status config
// ─────────────────────────────────────────────
const STATUS_CONFIG = {
  READY: {
    pill:    'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400',
    row:     '',
    dot:     'bg-emerald-500',
  },
  PENDING: {
    pill:    'bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400',
    row:     'bg-amber-50/30 dark:bg-amber-900/10',
    dot:     'bg-amber-400',
  },
  PROCESSING: {
    pill:    'bg-sky-50 text-sky-600 dark:bg-sky-900/30 dark:text-sky-400',
    row:     'bg-sky-50/30 dark:bg-sky-900/10',
    dot:     'bg-sky-500',
  },
  FAILED: {
    pill:    'bg-red-50 text-red-500 dark:bg-red-900/30 dark:text-red-400',
    row:     'bg-red-50/20 dark:bg-red-900/10',
    dot:     'bg-red-500',
  },
}

// ─────────────────────────────────────────────
// StatusBadge
// ─────────────────────────────────────────────
function StatusBadge({ status }) {
  const cfg          = STATUS_CONFIG[status]
  const isProcessing = status === 'PROCESSING'
  const isPending    = status === 'PENDING'
  const isSpinning   = isProcessing || isPending

  return (
    <div className="flex flex-col gap-1">
      <span className={`
        inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full
        text-[10.5px] font-semibold capitalize w-fit
        ${cfg?.pill ?? 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'}
      `}>
        {isSpinning ? (
          <span className="inline-block w-2.5 h-2.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
        ) : (
          <span className={`inline-block w-1.5 h-1.5 rounded-full ${cfg?.dot ?? 'bg-zinc-400'}`} />
        )}
        {status?.toLowerCase() ?? '—'}
      </span>

      {/* Animated progress bar for PROCESSING */}
      {isProcessing && (
        <div className="w-full max-w-[80px] h-0.5 rounded-full bg-sky-100 dark:bg-sky-900/40 overflow-hidden">
          <div className="h-full bg-sky-500 rounded-full animate-[progress_1.5s_ease-in-out_infinite]"
            style={{ animation: 'progress 1.5s ease-in-out infinite' }}
          />
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────
function shortType(contentType) {
  if (!contentType) return '—'
  const part = contentType.split('/').pop()
  return part
    .replace('vnd.openxmlformats-officedocument.wordprocessingml.document', 'DOCX')
    .replace('vnd.ms-excel', 'XLS')
    .toUpperCase()
    .slice(0, 8)
}

function SortIcon({ col, sortCol, sortDir }) {
  if (sortCol !== col) return <ChevronsUpDown className="w-3 h-3 text-zinc-300 dark:text-zinc-600" />
  return sortDir === 'asc'
    ? <ChevronUp   className="w-3 h-3 text-zinc-600 dark:text-zinc-300" />
    : <ChevronDown className="w-3 h-3 text-zinc-600 dark:text-zinc-300" />
}

// ─────────────────────────────────────────────
// Inline delete confirm
// ─────────────────────────────────────────────
function DeleteCell({ docId, onDelete }) {
  const [confirming, setConfirming] = useState(false)
  const [deleting,   setDeleting]   = useState(false)

  const handleConfirm = async () => {
    setDeleting(true)
    await onDelete?.(docId)
    setDeleting(false)
    setConfirming(false)
  }

  if (confirming) {
    return (
      <div className="flex items-center justify-end gap-1">
        <button
          type="button"
          onClick={handleConfirm}
          disabled={deleting}
          className="flex items-center gap-1 px-2 py-1 rounded-md bg-red-500 text-white text-[11px] font-medium hover:bg-red-600 transition-colors disabled:opacity-60"
        >
          {deleting
            ? <span className="w-3 h-3 rounded-full border-2 border-white border-t-transparent animate-spin" />
            : <Check className="w-3 h-3" strokeWidth={2.5} />
          }
          Delete
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="p-1 rounded-md text-zinc-400 dark:text-zinc-500 hover:text-zinc-600 dark:hover:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors"
        >
          <X className="w-3 h-3" strokeWidth={2.5} />
        </button>
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      className="text-zinc-300 dark:text-zinc-600 hover:text-red-500 dark:hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100 p-1.5 rounded-md hover:bg-red-50 dark:hover:bg-red-900/20"
      title="Delete"
    >
      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} />
    </button>
  )
}

// ─────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────
export default function DocumentTable({ documents, onDelete, onUpload }) {
  const { t } = useTranslation()

  const [sortCol,   setSortCol]   = useState('uploaded')
  const [sortDir,   setSortDir]   = useState('desc')
  const [selected,  setSelected]  = useState(new Set())
  const [bulkDeleting, setBulkDeleting] = useState(false)

  // ── Sorting ──────────────────────────────────
  const toggleSort = useCallback((col) => {
    setSortCol(prev => {
      if (prev === col) { setSortDir(d => d === 'asc' ? 'desc' : 'asc'); return col }
      setSortDir('asc')
      return col
    })
  }, [])

  const sorted = [...documents].sort((a, b) => {
    let av, bv
    if (sortCol === 'name')     { av = a.name.toLowerCase();    bv = b.name.toLowerCase() }
    if (sortCol === 'status')   { av = a.status;                bv = b.status }
    if (sortCol === 'chunks')   { av = a.chunks ?? -1;          bv = b.chunks ?? -1 }
    if (sortCol === 'type')     { av = shortType(a.size);       bv = shortType(b.size) }
    if (sortCol === 'uploaded') { av = a.uploaded;              bv = b.uploaded }
    if (av < bv) return sortDir === 'asc' ? -1 : 1
    if (av > bv) return sortDir === 'asc' ?  1 : -1
    return 0
  })

  // ── Selection ─────────────────────────────────
  const allSelected  = selected.size === documents.length && documents.length > 0
  const someSelected = selected.size > 0 && !allSelected

  const toggleAll = () => {
    setSelected(allSelected ? new Set() : new Set(documents.map(d => d.id)))
  }
  const toggleRow = (id) => {
    setSelected(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const handleBulkDelete = async () => {
    setBulkDeleting(true)
    await Promise.all([...selected].map(id => onDelete?.(id)))
    setSelected(new Set())
    setBulkDeleting(false)
  }

  // ── Column headers ────────────────────────────
  const COLS = [
    { key: 'name',     label: t('name'),     sortable: true  },
    { key: 'status',   label: t('status'),   sortable: true  },
    { key: 'chunks',   label: t('chunks'),   sortable: true  },
    { key: 'type',     label: t('type'),     sortable: true  },
    { key: 'uploaded', label: t('uploaded'), sortable: true  },
    { key: 'actions',  label: '',            sortable: false },
  ]

  // ── Empty state ───────────────────────────────
  if (documents.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-3">
        <div className="w-12 h-12 rounded-xl bg-zinc-100 dark:bg-zinc-700 flex items-center justify-center">
          <FileText className="w-5 h-5 text-zinc-300 dark:text-zinc-500" strokeWidth={1.5} />
        </div>
        <div className="text-center">
          <p className="text-[13px] font-semibold text-zinc-600 dark:text-zinc-400 mb-0.5">
            {t('no_documents_found') || 'No documents yet'}
          </p>
          <p className="text-[12px] text-zinc-400 dark:text-zinc-500">
            Upload a file to get started
          </p>
        </div>
        {onUpload && (
          <button
            type="button"
            onClick={onUpload}
            className="flex items-center gap-1.5 mt-1 px-3.5 py-2 rounded-lg bg-zinc-900 dark:bg-zinc-700 text-white text-[12px] font-medium hover:bg-zinc-700 dark:hover:bg-zinc-600 transition-all active:scale-95"
          >
            <Upload className="w-3.5 h-3.5" strokeWidth={2} />
            Upload document
          </button>
        )}
      </div>
    )
  }

  return (
    <div>
      {/* ── Bulk action bar ── */}
      {selected.size > 0 && (
        <div className="flex items-center justify-between mb-3 px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-700/50 border border-zinc-200 dark:border-zinc-600">
          <span className="text-[12px] text-zinc-600 dark:text-zinc-400 font-medium">
            {selected.size} selected
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelected(new Set())}
              className="text-[12px] text-zinc-400 dark:text-zinc-500 hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={handleBulkDelete}
              disabled={bulkDeleting}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-red-500 hover:bg-red-600 text-white text-[12px] font-medium transition-colors disabled:opacity-60"
            >
              {bulkDeleting
                ? <span className="w-3 h-3 rounded-full border-2 border-white border-t-transparent animate-spin" />
                : <Trash2 className="w-3 h-3" strokeWidth={2} />
              }
              Delete {selected.size}
            </button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto -mx-1">
        <table className="w-full text-sm min-w-[520px]">

          {/* ── Header ── */}
          <thead>
            <tr className="border-b border-zinc-100 dark:border-zinc-700">
              {/* Checkbox */}
              <th className="pb-3 pr-3 w-8">
                <button type="button" onClick={toggleAll} className="text-zinc-400 dark:text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors">
                  {allSelected
                    ? <CheckSquare className="w-4 h-4" strokeWidth={2} />
                    : someSelected
                      ? <CheckSquare className="w-4 h-4 opacity-50" strokeWidth={2} />
                      : <Square className="w-4 h-4" strokeWidth={2} />
                  }
                </button>
              </th>
              {COLS.map(({ key, label, sortable }) => (
                <th
                  key={key}
                  onClick={() => sortable && toggleSort(key)}
                  className={`
                    text-left text-[11px] font-semibold text-zinc-400 dark:text-zinc-500
                    uppercase tracking-wide pb-3 pr-4 last:pr-0 last:text-right
                    ${sortable ? 'cursor-pointer hover:text-zinc-600 dark:hover:text-zinc-300 select-none' : ''}
                    transition-colors
                  `}
                >
                  {sortable ? (
                    <span className="inline-flex items-center gap-1">
                      {label}
                      <SortIcon col={key} sortCol={sortCol} sortDir={sortDir} />
                    </span>
                  ) : label}
                </th>
              ))}
            </tr>
          </thead>

          {/* ── Body ── */}
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-700/60">
            {sorted.map((doc) => {
              const cfg        = STATUS_CONFIG[doc.status]
              const isSelected = selected.has(doc.id)
              return (
                <tr
                  key={doc.id}
                  className={`
                    group transition-all duration-150
                    ${isSelected
                      ? 'bg-zinc-50 dark:bg-zinc-700/40'
                      : cfg?.row
                        ? `${cfg.row} hover:brightness-95`
                        : 'hover:bg-zinc-50 dark:hover:bg-zinc-700/20'
                    }
                  `}
                >
                  {/* Checkbox */}
                  <td className="py-3 pr-3">
                    <button type="button" onClick={() => toggleRow(doc.id)}
                      className="text-zinc-300 dark:text-zinc-600 hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors">
                      {isSelected
                        ? <CheckSquare className="w-4 h-4 text-zinc-700 dark:text-zinc-300" strokeWidth={2} />
                        : <Square className="w-4 h-4" strokeWidth={2} />
                      }
                    </button>
                  </td>

                  {/* Name */}
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="shrink-0 text-zinc-400 dark:text-zinc-500">
                        <DocumentIcon />
                      </div>
                      <span className="font-mono text-[12px] text-zinc-700 dark:text-zinc-200 truncate max-w-[130px] md:max-w-[200px]">
                        {doc.name}
                      </span>
                    </div>
                  </td>

                  {/* Status */}
                  <td className="py-3 pr-4">
                    <StatusBadge status={doc.status} />
                  </td>

                  {/* Chunks */}
                  <td className="py-3 pr-4 text-zinc-500 dark:text-zinc-400 text-[12px] tabular-nums">
                    {doc.chunks != null ? doc.chunks : <span className="text-zinc-300 dark:text-zinc-600">—</span>}
                  </td>

                  {/* Type */}
                  <td className="py-3 pr-4">
                    <span className="text-[11px] font-mono font-medium px-1.5 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-700 text-zinc-500 dark:text-zinc-400">
                      {shortType(doc.size)}
                    </span>
                  </td>

                  {/* Uploaded */}
                  <td className="py-3 pr-4 text-zinc-400 dark:text-zinc-500 text-[12px] whitespace-nowrap tabular-nums">
                    {doc.uploaded}
                  </td>

                  {/* Delete */}
                  <td className="py-3 text-right">
                    <DeleteCell docId={doc.id} onDelete={onDelete} />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Progress bar keyframes injected inline */}
      <style>{`
        @keyframes progress {
          0%   { width: 0%;   margin-left: 0% }
          50%  { width: 70%;  margin-left: 15% }
          100% { width: 0%;   margin-left: 100% }
        }
      `}</style>
    </div>
  )
}