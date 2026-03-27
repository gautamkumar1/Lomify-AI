'use client'

import { useState, useRef, useMemo, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import AppShell from '@/components/layout/AppShell'
import DocumentTable from '@/components/documents/DocumentTable'
import { useUploadDocumentMutation, useGetDocumentsQuery, useDeleteDocumentMutation } from '@/lib/ApiSlice'
import { Upload, Search, Loader2 } from 'lucide-react'
import { showError, showSuccess, errorFromAPI } from '@/lib/toast'
import { getToastMessage } from '@/lib/toastMessages'
import i18n from '@/lib/i18n'

const POLL_INTERVAL_MS = 3000
function normalizeDoc(doc) {
  return {
    id:       doc.id,
    name:     doc.filename,
    userId:   doc.user_id,
    scope:    doc.scope || 'tenant',
    status:   doc.status,         
    chunks:   doc.chunk_count,
    contentType: doc.content_type,
    fileSize:    doc.file_size || 0, 
    uploaded: doc.created_at.slice(0, 10),
  }
}

export default function DocumentsPage() {
  const { t } = useTranslation()
  const inputRef = useRef(null)
  const [search,    setSearch]    = useState('')
  const [scopeFilter, setScopeFilter] = useState('all')
  const [uploadScope, setUploadScope] = useState('tenant')
  const [localDocs, setLocalDocs] = useState([]) 

  const [uploadDocument]   = useUploadDocumentMutation()
  const [deleteDocument]   = useDeleteDocumentMutation()

  const [isTabVisible, setIsTabVisible] = useState(
    typeof document !== 'undefined' ? !document.hidden : true
  )
  const prevDataRef = useRef(undefined)
  useEffect(() => {
    const onVisibilityChange = () => setIsTabVisible(!document.hidden)
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => document.removeEventListener('visibilitychange', onVisibilityChange)
  }, [])

  const { data, isLoading, isError, refetch } = useGetDocumentsQuery(undefined, {
    pollingInterval: (() => {
      const prevData = prevDataRef.current
      const prevServerDocs = (prevData?.documents ?? []).map(normalizeDoc)
      const prevServerIds = new Set(prevServerDocs.map((d) => d.id))
      const prevAllDocs = [
        ...localDocs.filter((d) => !prevServerIds.has(d.id)),
        ...prevServerDocs,
      ]
      const hasPendingOrProcessing = prevAllDocs.some(
        (d) =>
          d._uploading ||
          d.status === 'PENDING' ||
          d.status === 'PROCESSING'
      )
      return hasPendingOrProcessing && isTabVisible ? POLL_INTERVAL_MS : 0
    })(),
    refetchOnFocus: true,
  })
  prevDataRef.current = data
  
    useEffect(() => {
    if (isError) {
      errorFromAPI('FAILED_TO_LOAD_DOCUMENTS')
    }
  }, [isError])


  const serverDocs = useMemo(() => (data?.documents ?? []).map(normalizeDoc), [data])
  const serverIds = new Set(serverDocs.map((d) => d.id))
  const allDocs   = [
    ...localDocs.filter((d) => !serverIds.has(d.id)),
    ...serverDocs,
  ]

  const searchedDocs = allDocs.filter((d) =>
    d.name.toLowerCase().includes(search.toLowerCase())
  )
  const tenantDocuments = searchedDocs.filter((d) => d.scope === 'tenant')
  const privateDocuments = searchedDocs.filter((d) => d.scope === 'private')
  const branchDocuments = searchedDocs.filter((d) => d.scope === 'branch')
  const tenantAndPrivateDocuments = searchedDocs.filter((d) => d.scope === 'tenant' || d.scope === 'private')

  const scopeButtons = [
    { id: 'all', label: t('all') || 'All' },
    { id: 'tenant', label: t('sharedShort') || 'Tenant' },
    { id: 'private', label: t('privateShort') || 'Private' },
    { id: 'branch', label: t('branch') || 'Branch' },
  ]

  // ── Upload ────────────────────────────────────────────────────────────────

  const handleUpload = async (files) => {
    const fileArr = Array.from(files)
    if (!fileArr.length) return

    const optimistic = fileArr.map((f, i) => ({
      id:        `optimistic-${Date.now()}-${i}`,
      name:      f.name,
      userId:    null,
      scope:     uploadScope,
      status:    'PENDING',
      chunks:    null,
      contentType:  f.type,
      fileSize:      f.size || 0,
      uploaded:  new Date().toISOString().slice(0, 10),
      _uploading: true,
    }))
    setLocalDocs((prev) => [...optimistic, ...prev])

    await Promise.all(fileArr.map(async (file, idx) => {
      const tempId = optimistic[idx].id
      try {
        const formData = new FormData()
        formData.append('file', file)
        formData.append('scope', uploadScope)

        const result = await uploadDocument(formData)
        if (result.error) throw new Error(result.error.data?.detail || 'Upload failed')

        setLocalDocs((prev) => prev.filter((d) => d.id !== tempId))
        const successMsg = getToastMessage('UPLOAD_SUCCESS', i18n.language)
        showSuccess('UPLOAD_SUCCESS', `${file.name} ${successMsg}`)
        refetch()
      } catch (err) {
        setLocalDocs((prev) => prev.filter((d) => d.id !== tempId))
        const errorMsg = err.message || getToastMessage('UPLOAD_FAILED', i18n.language)
        showError('UPLOAD_FAILED', `${file.name}: ${errorMsg}`)
      }
    }))
  }

  const handleDelete = async (id) => {
    // Optimistic rows (e.g. optimistic-*) are only in local state
    if (String(id).startsWith('optimistic-')) {
      setLocalDocs((prev) => prev.filter((d) => d.id !== id))
      return
    }
    try {
      await deleteDocument(id).unwrap()
      setLocalDocs((prev) => prev.filter((d) => d.id !== id))
      refetch()
    } catch (err) {
      console.error('Delete failed:', err)
      // Optionally show toast; list will refresh on next refetch
      refetch()
    }
  }

  return (
      <AppShell>
        <div className="max-w-5xl mx-auto px-4 md:px-8 py-7 md:py-10">

          {/* ── Header ── */}
          <div className="flex items-start justify-between mb-7 gap-4">
            <div>
              <h1 className="text-[22px] font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">
                {t('documentsTitle')}
              </h1>
              <p className="text-[13px] text-zinc-400 dark:text-zinc-500 mt-0.5 hidden sm:block">
                {t('documentsSubtitle')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="
                flex items-center gap-1.5 bg-zinc-900 dark:bg-zinc-700 text-white
                text-[13px] font-medium px-3.5 py-2 rounded-lg
                hover:bg-zinc-700 dark:hover:bg-zinc-600 active:scale-95
                transition-all duration-150 shadow-sm shrink-0
              "
            >
              <Upload className="w-3.5 h-3.5" strokeWidth={2.2} />
              {t('upload')}
            </button>
            <input
              ref={inputRef}
              type="file"
              multiple
              className="hidden"
              accept=".pdf,.docx,.md,.txt,.yaml,.png,.jpg,.jpeg,.jfif"
              onChange={(e) => { handleUpload(e.target.files); e.target.value = '' }}
            />
          </div>

          <div className="mb-4">
            <label className="block text-[12px] font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">
              {t('visibility')}
            </label>
            <select
              value={uploadScope}
              onChange={(e) => setUploadScope(e.target.value)}
              className="w-full sm:w-[320px] px-3 py-2.5 border border-zinc-200 dark:border-zinc-700 rounded-xl text-[13px] text-zinc-800 dark:text-zinc-100 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-zinc-200 dark:focus:ring-zinc-700"
            >
              <option value="private">{t('privateOnlyMe')}</option>
              <option value="tenant">{t('sharedWithCompany')}</option>
            </select>
          </div>

          <div className="relative mb-4">
            <Search
              className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500 pointer-events-none"
              strokeWidth={2}
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('searchDocuments')}
              className="
                w-full pl-10 pr-4 py-2.5 border border-zinc-200 dark:border-zinc-700 rounded-xl
                text-[13px] text-zinc-800 dark:text-zinc-100 bg-white dark:bg-zinc-800 placeholder-zinc-400 dark:placeholder-zinc-500
                focus:outline-none focus:ring-2 focus:ring-zinc-200 dark:focus:ring-zinc-700 focus:border-zinc-400 dark:focus:border-zinc-600
                transition-all duration-150
              "
            />
          </div>

          <div className="mb-4 flex flex-wrap items-center gap-2">
            {scopeButtons.map((btn) => {
              const isActive = scopeFilter === btn.id
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setScopeFilter(btn.id)}
                  className={`px-3 py-1.5 rounded-lg border text-[12px] font-semibold transition-colors ${
                    isActive
                      ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 dark:border-zinc-100'
                      : 'bg-white text-zinc-600 border-zinc-200 hover:bg-zinc-100 hover:text-zinc-800 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700 dark:hover:bg-zinc-700 dark:hover:text-zinc-100'
                  }`}
                >
                  {btn.label}
                </button>
              )
            })}
          </div>

          {/* ── Loading ── */}
          {isLoading && localDocs.length === 0 && (
            <div className="flex items-center justify-center py-16 gap-2 text-zinc-400 dark:text-zinc-500">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="text-[13px]">Loading documents…</span>
            </div>
          )}

          {/* ── Table ── */}
          {(!isLoading || localDocs.length > 0) && (
            <div className="space-y-5">
              {scopeFilter === 'all' && (tenantAndPrivateDocuments.length > 0 || branchDocuments.length === 0) && (
                <div className="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl p-4 md:p-5">
                  <DocumentTable documents={tenantAndPrivateDocuments} onDelete={handleDelete} />
                </div>
              )}

              {scopeFilter === 'all' && branchDocuments.length > 0 && (
                <div className="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl p-4 md:p-5">
                  <div className="mb-3">
                    <h2 className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-100">
                      {t('branchLevelDocuments') || 'Branch-level documents'}
                    </h2>
                    <p className="text-[12px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {t('branchLevelDocumentsHint') || 'Uploaded by admins for this branch. Only admins can delete these documents.'}
                    </p>
                  </div>
                  <DocumentTable documents={branchDocuments} />
                </div>
              )}

              {scopeFilter === 'tenant' && (
                <div className="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl p-4 md:p-5">
                  <DocumentTable documents={tenantDocuments} onDelete={handleDelete} />
                </div>
              )}

              {scopeFilter === 'private' && (
                <div className="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl p-4 md:p-5">
                  <DocumentTable documents={privateDocuments} onDelete={handleDelete} />
                </div>
              )}

              {scopeFilter === 'branch' && (
                <div className="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl p-4 md:p-5">
                  <div className="mb-3">
                    <h2 className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-100">
                      {t('branchLevelDocuments') || 'Branch-level documents'}
                    </h2>
                    <p className="text-[12px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {t('branchLevelDocumentsHint') || 'Uploaded by admins for this branch. Only admins can delete these documents.'}
                    </p>
                  </div>
                  <DocumentTable documents={branchDocuments} />
                </div>
              )}
            </div>
          )}

        </div>
      </AppShell>
  )
}