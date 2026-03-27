'use client'

import { useMemo, useRef, useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { useTranslation } from 'react-i18next'
import { Upload, Loader2 } from 'lucide-react'

import DocumentTable from '@/components/documents/DocumentTable'
import {
  useGetBranchDocumentsQuery,
  useUploadBranchDocumentMutation,
  useDeleteBranchDocumentMutation,
  useGetBranchesQuery,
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

export default function BranchDocumentsPage() {
  const { t } = useTranslation()
  const params = useParams()
  const branchId = params?.id

  const { data: branchesData } = useGetBranchesQuery()
  const branchName = useMemo(() => {
    return (branchesData?.branches ?? []).find((b) => b.id === branchId)?.name || branchId || ''
  }, [branchesData, branchId])

  const prevDataRef = useRef(undefined)
  const inputRef = useRef(null)

  const [uploadBranchDocument] = useUploadBranchDocumentMutation()
  const [deleteBranchDocument] = useDeleteBranchDocumentMutation()

  const { data, isLoading, refetch } = useGetBranchDocumentsQuery(branchId, {
    skip: !branchId,
    pollingInterval: (() => {
      const prevData = prevDataRef.current
      const serverDocs = (prevData?.documents ?? []).map(normalizeDoc)
      const prevServerIds = new Set(serverDocs.map((d) => d.id))
      const hasPendingOrProcessing = serverDocs
        .filter((d) => d.id && prevServerIds.has(d.id))
        .some((d) => d.status === 'INDEXING' || d.status === 'PENDING' || d.status === 'PROCESSING')
      return hasPendingOrProcessing ? POLL_INTERVAL_MS : 0
    })(),
  })

  prevDataRef.current = data

  const docs = useMemo(() => (data?.documents ?? []).map(normalizeDoc), [data])

  const handleUpload = async (files) => {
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

  useEffect(() => {
    // Ensure RTK Query polling keeps behaving after visibility changes.
    const onVis = () => refetch()
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [refetch])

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
    <div className="max-w-5xl mx-auto px-4 md:px-8 py-7 md:py-10">
      <div className="mb-7 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-semibold text-gray-900 dark:text-zinc-100">
            {t('documents') || 'Documents'} — {branchName}
          </h1>
          <p className="text-sm text-gray-500 dark:text-zinc-400 mt-1">
            Upload documents at branch level; they will be available for all tenants in this branch.
          </p>
        </div>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex items-center gap-1.5 bg-zinc-900 dark:bg-zinc-700 text-white text-[13px] font-medium px-3.5 py-2 rounded-lg hover:bg-zinc-700 dark:hover:bg-zinc-600 active:scale-95 transition-all shadow-sm shrink-0"
        >
          <Upload className="w-3.5 h-3.5" strokeWidth={2.2} />
          {t('upload') || 'Upload'}
        </button>
        <input
          ref={inputRef}
          type="file"
          multiple
          className="hidden"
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
          <span className="text-[13px]">Loading branch documents…</span>
        </div>
      )}

      {(!isLoading || docs.length > 0) && (
        <div className="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl p-4 md:p-5">
          <DocumentTable
            documents={docs}
            onDelete={handleDelete}
            onUpload={() => inputRef.current?.click()}
          />
        </div>
      )}
    </div>
  )
}

