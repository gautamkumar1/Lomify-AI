'use client'

import { useMemo, useRef, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Upload, Loader2 } from 'lucide-react'
import DocumentTable from '@/components/documents/DocumentTable'
import {
  useGetBranchDocumentsQuery,
  useUploadBranchDocumentMutation,
  useDeleteBranchDocumentMutation,
} from '@/lib/ApiSlice'
import { showError, showSuccess } from '@/lib/toast'
import { getToastMessage } from '@/lib/toastMessages'
import i18n from '@/lib/i18n'

const POLL_INTERVAL_MS = 3000

function normalizeDoc(doc) {
  return {
    id: doc.id,
    name: doc.filename,
    userId: doc.user_id,
    scope: doc.scope || 'tenant',
    status: doc.status,
    chunks: doc.chunk_count,
    contentType: doc.content_type,
    fileSize: doc.file_size || 0,
    uploaded: doc.created_at ? String(doc.created_at).slice(0, 10) : '',
  }
}

export default function BranchDocumentsPanel({ branchId, disabled = false }) {
  const { t } = useTranslation()
  const inputRef = useRef(null)
  const prevDataRef = useRef(undefined)

  const [uploadBranchDocument] = useUploadBranchDocumentMutation()
  const [deleteBranchDocument] = useDeleteBranchDocumentMutation()

  const { data, isLoading, refetch } = useGetBranchDocumentsQuery(branchId, {
    skip: !branchId || disabled,
    pollingInterval: (() => {
      const prevData = prevDataRef.current
      const serverDocs = (prevData?.documents ?? []).map(normalizeDoc)
      const hasPendingOrProcessing = serverDocs.some(
        (d) => d.status === 'INDEXING' || d.status === 'PENDING' || d.status === 'PROCESSING'
      )
      return hasPendingOrProcessing ? POLL_INTERVAL_MS : 0
    })(),
  })

  prevDataRef.current = data

  const docs = useMemo(() => (data?.documents ?? []).map(normalizeDoc), [data])

  useEffect(() => {
    const onVis = () => refetch()
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [refetch])

  const handleUpload = async (files) => {
    if (disabled) return
    const fileArr = Array.from(files ?? [])
    if (!fileArr.length || !branchId) return

    await Promise.all(
      fileArr.map(async (file) => {
        try {
          const formData = new FormData()
          formData.append('file', file)
          await uploadBranchDocument({ branchId, formData }).unwrap()
          showSuccess('UPLOAD_SUCCESS', `${file.name} ${getToastMessage('UPLOAD_SUCCESS', i18n.language)}`)
        } catch (err) {
          showError('UPLOAD_FAILED', `${file.name}: ${err?.data?.detail || getToastMessage('UPLOAD_FAILED', i18n.language)}`)
        }
      })
    )
    refetch()
  }

  const handleDelete = async (documentId) => {
    if (!branchId || !documentId) return
    try {
      await deleteBranchDocument({ branchId, documentId }).unwrap()
      refetch()
    } catch (err) {
      showError('DELETE_FAILED', err?.data?.detail || 'Failed to delete branch document')
    }
  }

  return (
    <section className="rounded-xl border border-zinc-200/80 dark:border-zinc-800/60 bg-white dark:bg-zinc-900/40 p-5 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-5">
        <div>
          <h2 className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-100">
            {t('documents') || 'Documents'}
          </h2>
          <p className="text-[12px] text-zinc-500 dark:text-zinc-400 mt-1 max-w-xl">
            Branch-level files are visible in RAG context for all tenants linked to this branch.
          </p>
        </div>
        <button
          type="button"
          disabled={disabled}
          onClick={() => !disabled && inputRef.current?.click()}
          className={`
            inline-flex items-center gap-2 shrink-0 px-4 py-2 rounded-xl text-[13px] font-semibold shadow-sm transition-all
            ${disabled
              ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-400 cursor-not-allowed border border-zinc-200 dark:border-zinc-700'
              : 'bg-zinc-900 dark:bg-orange-600 text-white dark:text-white hover:bg-zinc-800 dark:hover:bg-orange-500 border border-transparent'
            }
          `}
        >
          <Upload className="w-3.5 h-3.5" strokeWidth={2.2} />
          {t('upload') || 'Upload'}
        </button>
        <input
          ref={inputRef}
          type="file"
          multiple
          className="hidden"
          disabled={disabled}
          accept=".pdf,.docx,.md,.txt,.yaml,.png,.jpg,.jpeg,.jfif"
          onChange={(e) => {
            handleUpload(e.target.files)
            e.target.value = ''
          }}
        />
      </div>

      {isLoading && docs.length === 0 && (
        <div className="flex items-center justify-center py-16 gap-2 text-zinc-400 dark:text-zinc-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span className="text-[13px]">Loading documents…</span>
        </div>
      )}

      {(!isLoading || docs.length > 0) && (
        <div className="rounded-xl border border-zinc-100 dark:border-zinc-800/80 p-3 md:p-4 bg-zinc-50/50 dark:bg-zinc-950/30">
          <DocumentTable
            documents={docs}
            onDelete={disabled ? undefined : handleDelete}
            onUpload={disabled ? undefined : () => inputRef.current?.click()}
          />
        </div>
      )}
    </section>
  )
}
