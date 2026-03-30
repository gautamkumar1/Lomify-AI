'use client'
import { useState, useCallback, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { DocumentIcon } from '@/Icons/Icons'
import {
  Trash2, ChevronsUpDown, ChevronUp, ChevronDown,
  CheckSquare, Square, FileText, Upload, X,
  ChevronLeft, ChevronRight, AlertTriangle, Lock, Users,
} from 'lucide-react'

const PAGE_SIZE = 8
const STATUS_CONFIG = {
  READY: {
    pill: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
    dot:  'bg-emerald-400',
  },
  PENDING: {
    pill: 'bg-amber-500/10 text-amber-400 border border-amber-500/20',
    dot:  'bg-amber-400',
  },
  PROCESSING: {
    pill: 'bg-sky-500/10 text-sky-400 border border-sky-500/20',
    dot:  'bg-sky-400',
  },
  FAILED: {
    pill: 'bg-red-500/10 text-red-400 border border-red-500/20',
    dot:  'bg-red-400',
  },
}

const STATUS_FILTERS = ['ALL', 'READY', 'PROCESSING', 'PENDING', 'FAILED']
function StatusBadge({ status }) {
  const cfg        = STATUS_CONFIG[status]
  const isSpinning = status === 'PROCESSING' || status === 'PENDING'

  return (
    <div className="flex flex-col gap-1.5">
      <span className={`
        inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md
        text-[10.5px] font-semibold uppercase tracking-wide w-fit
        ${cfg?.pill ?? 'bg-zinc-800 text-zinc-400 border border-zinc-700'}
      `}>
        {isSpinning
          ? <span className="inline-block w-2 h-2 rounded-full border-[1.5px] border-current border-t-transparent animate-spin" />
          : <span className={`inline-block w-1.5 h-1.5 rounded-full ${cfg?.dot ?? 'bg-zinc-500'}`} />
        }
        {status?.toLowerCase() ?? '—'}
      </span>
      {status === 'PROCESSING' && (
        <div className="w-16 h-[2px] rounded-full bg-sky-500/20 overflow-hidden">
          <div className="h-full bg-sky-400 rounded-full" style={{ animation: 'progress 1.5s ease-in-out infinite' }} />
        </div>
      )}
    </div>
  )
}

function shortType(contentType) {
  if (!contentType) return '—'
  const part = contentType.split('/').pop()
  return part
    .replace('vnd.openxmlformats-officedocument.wordprocessingml.document', 'DOCX')
    .replace('vnd.ms-excel', 'XLS')
    .toUpperCase()
    .slice(0, 8)
}

function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '—'
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

function SortIcon({ col, sortCol, sortDir }) {
  if (sortCol !== col) return <ChevronsUpDown className="w-3 h-3 opacity-30" />
  return sortDir === 'asc'
    ? <ChevronUp   className="w-3 h-3" />
    : <ChevronDown className="w-3 h-3" />
}

function ScopeBadge({ scope, t }) {
  if (scope === 'private') {
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px] font-semibold">
        <Lock className="w-3 h-3" strokeWidth={2} />
        {t('privateShort')}
      </span>
    )
  }
  if (scope === 'branch') {
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-sky-500/10 text-sky-400 border border-sky-500/20 text-[10px] font-semibold">
        <Users className="w-3 h-3" strokeWidth={2} />
        {t('branch') || 'Branch'}
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-sky-500/10 text-sky-400 border border-sky-500/20 text-[10px] font-semibold">
      <Users className="w-3 h-3" strokeWidth={2} />
      {t('sharedShort')}
    </span>
  )
}

function DeleteModal({ target, onConfirm, onCancel, isDeleting }) {
  useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') onCancel() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onCancel])

  const isBulk = Array.isArray(target)
  const count  = isBulk ? target.length : 1
  const label  = isBulk ? `${count} documents` : `"${target?.name}"`

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onCancel}
      />
      {/* Panel */}
      <div className="relative z-10 w-full max-w-sm bg-[#0f0f13] border border-white/8 rounded-2xl shadow-2xl overflow-hidden">
        {/* Top accent line */}
        <div className="h-px w-full bg-gradient-to-r from-red-500/70 via-red-400/50 to-transparent" />

        <div className="p-6">
          {/* Icon + heading */}
          <div className="flex gap-4 mb-6">
            <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-red-400" strokeWidth={2} />
            </div>
            <div className="min-w-0 pt-0.5">
              <p className="text-[14px] font-semibold text-zinc-100 mb-1.5">
                {isBulk ? `Delete ${count} documents?` : 'Delete document?'}
              </p>
              <p className="text-[12.5px] text-zinc-500 leading-relaxed">
                <span className="text-zinc-300 break-all">{label}</span>
                {' '}will be permanently removed along with all processed chunks. This cannot be undone.
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2 justify-end">
            <button
              type="button"
              onClick={onCancel}
              disabled={isDeleting}
              className="px-4 py-2 rounded-xl text-[13px] font-medium text-zinc-400 bg-white/5 hover:bg-white/8 border border-white/8 disabled:opacity-40 transition-all"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={isDeleting}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-[13px] font-semibold bg-red-500 hover:bg-red-600 active:bg-red-700 text-white disabled:opacity-50 transition-all"
            >
              {isDeleting
                ? <span className="w-3.5 h-3.5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                : <Trash2 className="w-3.5 h-3.5" strokeWidth={2} />
              }
              {isDeleting ? 'Deleting…' : `Delete${isBulk ? ` ${count}` : ''}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function Pagination({ page, total, pageSize, onChange }) {
  const totalPages = Math.ceil(total / pageSize)
  if (totalPages <= 1) return null

  const pages  = Array.from({ length: totalPages }, (_, i) => i + 1)
  const visible = pages.filter(p => p === 1 || p === totalPages || Math.abs(p - page) <= 1)

  return (
    <div className="flex items-center justify-between pt-4 mt-1 border-t border-white/5">
      <p className="text-[12px] text-zinc-600 tabular-nums">
        {Math.min((page - 1) * pageSize + 1, total)}–{Math.min(page * pageSize, total)}
        <span className="text-zinc-700"> / {total}</span>
      </p>
      <div className="flex items-center gap-1">
        <button
          onClick={() => onChange(page - 1)}
          disabled={page === 1}
          className="p-1.5 rounded-lg text-zinc-600 hover:text-zinc-300 hover:bg-white/6 disabled:opacity-20 disabled:cursor-not-allowed transition-all"
        >
          <ChevronLeft className="w-3.5 h-3.5" strokeWidth={2} />
        </button>

        {visible.map((p, i) => {
          const prev = visible[i - 1]
          return (
            <span key={p} className="flex items-center">
              {prev && p - prev > 1 && (
                <span className="w-6 text-center text-[11px] text-zinc-700">…</span>
              )}
              <button
                onClick={() => onChange(p)}
                className={`w-7 h-7 rounded-lg text-[12px] font-semibold transition-all ${
                  p === page
                    ? 'bg-white/10 text-zinc-100 border border-white/12'
                    : 'text-zinc-600 hover:bg-white/6 hover:text-zinc-300'
                }`}
              >
                {p}
              </button>
            </span>
          )
        })}

        <button
          onClick={() => onChange(page + 1)}
          disabled={page === totalPages}
          className="p-1.5 rounded-lg text-zinc-600 hover:text-zinc-300 hover:bg-white/6 disabled:opacity-20 disabled:cursor-not-allowed transition-all"
        >
          <ChevronRight className="w-3.5 h-3.5" strokeWidth={2} />
        </button>
      </div>
    </div>
  )
}

export default function DocumentTable({ documents, onDelete, onUpload, onView }) {
  const { t } = useTranslation()
  const deletionEnabled = typeof onDelete === 'function'
  const viewingEnabled = typeof onView === 'function'

  const [sortCol,      setSortCol]      = useState('uploaded')
  const [sortDir,      setSortDir]      = useState('desc')
  const [selected,     setSelected]     = useState(new Set())
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [page,         setPage]         = useState(1)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [isDeleting,   setIsDeleting]   = useState(false)
  useEffect(() => { setPage(1) }, [statusFilter])

  const toggleSort = useCallback((col) => {
    setSortCol(prev => {
      if (prev === col) { setSortDir(d => d === 'asc' ? 'desc' : 'asc'); return col }
      setSortDir('asc')
      return col
    })
  }, [])

  const filtered = useMemo(() => {
    return documents.filter(d => statusFilter === 'ALL' || d.status === statusFilter)
  }, [documents, statusFilter])

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      let av, bv
      if (sortCol === 'name')     { av = a.name.toLowerCase();    bv = b.name.toLowerCase() }
      if (sortCol === 'status')   { av = a.status;                bv = b.status }
      if (sortCol === 'chunks')   { av = a.chunks ?? -1;          bv = b.chunks ?? -1 }
      if (sortCol === 'type') { av = shortType(a.contentType); bv = shortType(b.contentType) }
      if (sortCol === 'size') { av = a.fileSize ?? 0;          bv = b.fileSize ?? 0 }
      if (sortCol === 'uploaded') { av = a.uploaded;              bv = b.uploaded }
      if (av < bv) return sortDir === 'asc' ? -1 : 1
      if (av > bv) return sortDir === 'asc' ?  1 : -1
      return 0
    })
  }, [filtered, sortCol, sortDir])

  const paginated = useMemo(
    () => sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [sorted, page]
  )

  const counts = useMemo(() => {
    const c = { ALL: documents.length, READY: 0, PROCESSING: 0, PENDING: 0, FAILED: 0 }
    documents.forEach(d => { if (c[d.status] !== undefined) c[d.status]++ })
    return c
  }, [documents])

  const pageIds      = paginated.map(d => d.id)
  const allSelected  = pageIds.length > 0 && pageIds.every(id => selected.has(id))
  const someSelected = pageIds.some(id => selected.has(id)) && !allSelected

  const toggleAll = () => {
    setSelected(prev => {
      const next = new Set(prev)
      if (allSelected) pageIds.forEach(id => next.delete(id))
      else             pageIds.forEach(id => next.add(id))
      return next
    })
  }
  const toggleRow = (id) => {
    setSelected(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const handleDeleteConfirm = async () => {
    setIsDeleting(true)
    try {
      if (Array.isArray(deleteTarget)) {
        // bulk
        await Promise.all(deleteTarget.map(id => onDelete?.(id)))
        setSelected(new Set())
      } else {
        // single
        await onDelete?.(deleteTarget.id)
      }
    } finally {
      setIsDeleting(false)
      setDeleteTarget(null)
    }
  }

  const COLS = [
    { key: 'name',     label: t('name'),     sortable: true  },
    { key: 'status',   label: t('status'),   sortable: true  },
    { key: 'chunks',   label: t('chunks'),   sortable: true  },
    { key: 'type',     label: t('type'),     sortable: true  },
    { key: 'size',     label: t('size') || 'Size', sortable: true  },
    { key: 'uploaded', label: t('uploaded'), sortable: true  },
    { key: 'actions',  label: '',            sortable: false },
  ]

  // ── Empty state ───────────────────────────────
  if (documents.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <div className="w-14 h-14 rounded-2xl bg-white/4 border border-white/6 flex items-center justify-center">
          <FileText className="w-6 h-6 text-zinc-600" strokeWidth={1.4} />
        </div>
        <div className="text-center">
          <p className="text-[13.5px] font-semibold text-zinc-400 mb-1">
            {t('no_documents_found') || 'No documents yet'}
          </p>
          <p className="text-[12.5px] text-zinc-600">Upload a file to get started</p>
        </div>
        {onUpload && (
          <button
            type="button"
            onClick={onUpload}
            className="flex items-center gap-2 mt-1 px-4 py-2 rounded-xl bg-white/8 hover:bg-white/12 border border-white/10 text-zinc-300 text-[12.5px] font-semibold transition-all active:scale-95"
          >
            <Upload className="w-3.5 h-3.5" strokeWidth={2} />
            Upload document
          </button>
        )}
      </div>
    )
  }

  return (
    <>
      <div>
        <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
          {deletionEnabled && selected.size > 0 && (
            <div className="flex items-center gap-2 pl-3 pr-1.5 py-1.5 rounded-xl bg-white/4 border border-white/8">
              <span className="text-[12px] text-zinc-400 font-medium">
                {selected.size} selected
              </span>
              <button
                type="button"
                onClick={() => setSelected(new Set())}
                className="p-1 text-zinc-600 hover:text-zinc-400 transition-colors"
              >
                <X className="w-3 h-3" strokeWidth={2.5} />
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget([...selected])}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-red-500 hover:bg-red-600 text-white text-[12px] font-semibold transition-colors"
              >
                <Trash2 className="w-3 h-3" strokeWidth={2} />
                Delete {selected.size}
              </button>
            </div>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/4 border border-white/6 flex items-center justify-center">
              <FileText className="w-4.5 h-4.5 text-zinc-600" strokeWidth={1.5} />
            </div>
            <p className="text-[13px] text-zinc-500">No documents match this filter.</p>
            <button
              type="button"
              onClick={() => setStatusFilter('ALL')}
              className="text-[12px] text-zinc-600 hover:text-zinc-400 underline underline-offset-2 transition-colors"
            >
              Clear filter
            </button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px]">

                {/* ── Header ── */}
                <thead>
                  <tr className="border-b border-white/5">
                    <th className="pb-3 pr-3 w-8">
                      {deletionEnabled ? (
                        <button type="button" onClick={toggleAll} className="text-zinc-600 hover:text-zinc-300 transition-colors">
                          {allSelected
                            ? <CheckSquare className="w-3.5 h-3.5 text-zinc-300" strokeWidth={2} />
                            : someSelected
                              ? <CheckSquare className="w-3.5 h-3.5 opacity-40" strokeWidth={2} />
                              : <Square className="w-3.5 h-3.5" strokeWidth={2} />
                          }
                        </button>
                      ) : null}
                    </th>
                    {COLS.map(({ key, label, sortable }) => (
                      <th
                        key={key}
                        onClick={() => sortable && toggleSort(key)}
                        className={`
                          text-left text-[10px] font-bold text-zinc-700
                          uppercase tracking-widest pb-3 pr-5 last:pr-0 last:text-right
                          ${sortable ? 'cursor-pointer select-none' : ''}
                          transition-colors
                        `}
                      >
                        {sortable ? (
                          <span className="inline-flex items-center gap-1 text-zinc-600 hover:text-zinc-400 transition-colors">
                            {label}
                            <SortIcon col={key} sortCol={sortCol} sortDir={sortDir} />
                          </span>
                        ) : label}
                      </th>
                    ))}
                  </tr>
                </thead>

                {/* ── Body ── */}
                <tbody className="divide-y divide-white/[0.04]">
                  {paginated.map((doc) => {
                    const isSelected = selected.has(doc.id)
                    return (
                      <tr
                        key={doc.id}
                        className={`group transition-colors duration-100 ${
                          isSelected ? 'bg-white/[0.035]' : 'hover:bg-white/[0.025]'
                        }`}
                      >
                        {/* Checkbox */}
                        <td className="py-3.5 pr-3">
                          {deletionEnabled ? (
                            <button
                              type="button"
                              onClick={() => toggleRow(doc.id)}
                              className="text-zinc-700 hover:text-zinc-300 transition-colors"
                            >
                              {isSelected
                                ? <CheckSquare className="w-3.5 h-3.5 text-zinc-300" strokeWidth={2} />
                                : <Square className="w-3.5 h-3.5" strokeWidth={2} />
                              }
                            </button>
                          ) : null}
                        </td>

                        {/* Name */}
                        <td className="py-3.5 pr-5">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-7 h-7 rounded-lg bg-white/5 border border-white/7 flex items-center justify-center shrink-0 text-zinc-600">
                              <DocumentIcon />
                            </div>
                            <span className="font-mono text-[12.5px] text-black dark:text-zinc-200 truncate max-w-[130px] md:max-w-[200px]">
                              {doc.name}
                            </span>
                          </div>
                          <div className="mt-1 flex items-center gap-2">
                            <ScopeBadge scope={doc.scope} t={t} />
                          </div>
                        </td>

                        {/* Status */}
                        <td className="py-3.5 pr-5">
                          <StatusBadge status={doc.status} />
                        </td>

                        {/* Chunks */}
                        <td className="py-3.5 pr-5 text-[12px] tabular-nums">
                          {doc.chunks != null
                            ? <span className="text-zinc-400">{doc.chunks}</span>
                            : <span className="text-zinc-700">—</span>
                          }
                        </td>

                        {/* Type */}
                        <td className="py-3.5 pr-5">
                          <span className="text-[10.5px] font-mono font-semibold px-1.5 py-0.5 rounded-md bg-white/5 border border-white/7 text-zinc-500">
                            {shortType(doc.contentType)}
                          </span>
                        </td>

                        {/* Size */}
                        <td className="py-3.5 pr-5 text-[12px] tabular-nums">
                          <span className="text-zinc-400">{formatBytes(doc.fileSize)}</span>
                        </td>

                        {/* Uploaded */}
                        <td className="py-3.5 pr-5 text-[12px] text-zinc-600 whitespace-nowrap tabular-nums">
                          {doc.uploaded}
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {viewingEnabled && doc.contentType === 'application/pdf' && doc.status === 'READY' ? (
                              <button
                                type="button"
                                onClick={() => onView?.(doc)}
                                className="opacity-0 group-hover:opacity-100 p-1.5 rounded-md text-zinc-600 hover:text-orange-400 hover:bg-orange-500/10 transition-all"
                                title="View"
                              >
                                <FileText className="w-3.5 h-3.5" strokeWidth={1.8} />
                              </button>
                            ) : null}

                            {deletionEnabled ? (
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(doc)}
                                className="opacity-0 group-hover:opacity-100 p-1.5 rounded-md text-zinc-600 hover:text-red-400 hover:bg-red-500/10 transition-all"
                                title="Delete"
                              >
                                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} />
                              </button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* ── Pagination ── */}
            <Pagination
              page={page}
              total={filtered.length}
              pageSize={PAGE_SIZE}
              onChange={setPage}
            />
          </>
        )}
      </div>

      {deleteTarget && (
        <DeleteModal
          target={deleteTarget}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setDeleteTarget(null)}
          isDeleting={isDeleting}
        />
      )}

      <style>{`
        @keyframes progress {
          0%   { width: 0%;  margin-left: 0% }
          50%  { width: 70%; margin-left: 15% }
          100% { width: 0%;  margin-left: 100% }
        }
      `}</style>
    </>
  )
}