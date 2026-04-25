'use client'

import { useState, useRef, useMemo, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'
import Cookies from 'js-cookie'
import AppShell from '@/components/layout/AppShell'
import DocumentTable from '@/components/documents/DocumentTable'
import PdfViewerModal from '@/components/documents/PdfViewerModal'
import UploadModal from '@/components/ui/upload-modal'
import {
  getDocumentUrlEndpoint,
  useUploadDocumentMutation,
  useGetDocumentsQuery,
  useDeleteDocumentMutation,
} from '@/lib/ApiSlice'
import { Upload, Search } from 'lucide-react'
import { showError, showSuccess, errorFromAPI } from '@/lib/toast'
import { getToastMessage } from '@/lib/toastMessages'
import i18n from '@/lib/i18n'
import { LumaSpin } from '@/components/ui/luma-spin'
import { PageWrapper, itemVariants } from '@/components/ui/page-wrapper'
import { PageScrollLayout } from '@/components/ui/page-scroll-layout'
import { fireCelebration } from '@/lib/confetti'

const POLL_INTERVAL_MS = 3000

function normalizeDoc(doc) {
  return {
    id:          doc.id,
    name:        doc.filename,
    userId:      doc.user_id,
    scope:       doc.scope || 'private',
    status:      doc.status,
    chunks:      doc.chunk_count,
    contentType: doc.content_type,
    fileSize:    doc.file_size || 0,
    uploaded:    doc.created_at.slice(0, 10),
  }
}

export default function DocumentsPage() {
  const { t } = useTranslation()
  const [search,      setSearch]      = useState('')
  const [scopeFilter, setScopeFilter] = useState('all')
  const [localDocs,   setLocalDocs]   = useState([])
  const [modalOpen,   setModalOpen]   = useState(false)
  const [uploading,   setUploading]   = useState(false)
  const [viewingDoc,  setViewingDoc]  = useState(null)
  const [downloadingDoc, setDownloadingDoc] = useState(null)

  const [uploadDocument] = useUploadDocumentMutation()
  const [deleteDocument] = useDeleteDocumentMutation()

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
      const prevServerIds  = new Set(prevServerDocs.map((d) => d.id))
      const prevAllDocs    = [
        ...localDocs.filter((d) => !prevServerIds.has(d.id)),
        ...prevServerDocs,
      ]
      const hasPendingOrProcessing = prevAllDocs.some(
        (d) => d._uploading || d.status === 'PENDING' || d.status === 'PROCESSING'
      )
      return hasPendingOrProcessing && isTabVisible ? POLL_INTERVAL_MS : 0
    })(),
    refetchOnFocus: true,
  })
  prevDataRef.current = data

  useEffect(() => {
    if (isError) errorFromAPI('FAILED_TO_LOAD_DOCUMENTS')
  }, [isError])

  const serverDocs = useMemo(() => (data?.documents ?? []).map(normalizeDoc), [data])
  const serverIds  = new Set(serverDocs.map((d) => d.id))
  const allDocs    = [
    ...localDocs.filter((d) => !serverIds.has(d.id)),
    ...serverDocs,
  ]

  const handleView = (doc) => {
    setViewingDoc({ id: doc.id, filename: doc.name, scope: doc.scope })
  }

  useEffect(() => {
    if (!downloadingDoc?.id) return

    let cancelled = false

    ;(async () => {
      try {
        const token = Cookies.get('access_token')
        const res = await fetch(getDocumentUrlEndpoint(downloadingDoc.id), {
          credentials: 'include',
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        })

        if (!res.ok) {
          let message = `Failed to fetch download URL (HTTP ${res.status})`
          try {
            const j = await res.json()
            message = j?.detail?.message || j?.detail || j?.message || message
          } catch {
            const t = await res.text().catch(() => '')
            if (t) message = t
          }
          throw new Error(message)
        }

        const payload = await res.json()
        const url = payload?.url
        const filename = payload?.filename || downloadingDoc.name || 'document.pdf'
        if (!url) throw new Error('Download URL missing in response')

        if (cancelled) return

        const link = document.createElement('a')
        link.href = url
        link.download = filename
        link.style.display = 'none'
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
      } catch (err) {
        showError('DOWNLOAD_FAILED', err?.message || 'Failed to download document')
      } finally {
        if (!cancelled) setDownloadingDoc(null)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [downloadingDoc])

  const searchedDocs           = allDocs.filter((d) => d.name.toLowerCase().includes(search.toLowerCase()))
  const tenantDocuments        = searchedDocs.filter((d) => d.scope === 'tenant')
  const privateDocuments       = searchedDocs.filter((d) => d.scope === 'private')
  const branchDocuments        = searchedDocs.filter((d) => d.scope === 'branch')
  const tenantAndPrivateDocs   = searchedDocs.filter((d) => d.scope === 'tenant' || d.scope === 'private')

  const scopeButtons = [
    { id: 'all',     label: t('all')          || 'All' },
    { id: 'tenant',  label: t('sharedShort')  || 'Shared' },
    { id: 'private', label: t('privateShort') || 'Private' },
    { id: 'branch',  label: t('branch')       || 'Branch' },
  ]

  const handleUpload = async (files, scope) => {
    const fileArr = Array.from(files)
    if (!fileArr.length) return
    setUploading(true)

    const optimistic = fileArr.map((f, i) => ({
      id:          `optimistic-${Date.now()}-${i}`,
      name:        f.name,
      userId:      null,
      scope,
      status:      'PENDING',
      chunks:      null,
      contentType: f.type,
      fileSize:    f.size || 0,
      uploaded:    new Date().toISOString().slice(0, 10),
      _uploading:  true,
    }))
    setLocalDocs((prev) => [...optimistic, ...prev])

    let successCount = 0
    await Promise.all(fileArr.map(async (file, idx) => {
      const tempId = optimistic[idx].id
      try {
        const formData = new FormData()
        formData.append('file', file)
        formData.append('scope', scope)
        const result = await uploadDocument(formData)
        if (result.error) throw new Error(result.error.data?.detail || 'Upload failed')
        setLocalDocs((prev) => prev.filter((d) => d.id !== tempId))
        showSuccess('UPLOAD_SUCCESS', `${file.name} ${getToastMessage('UPLOAD_SUCCESS', i18n.language)}`)
        successCount++
        refetch()
      } catch (err) {
        setLocalDocs((prev) => prev.filter((d) => d.id !== tempId))
        showError('UPLOAD_FAILED', `${file.name}: ${err.message || getToastMessage('UPLOAD_FAILED', i18n.language)}`)
      }
    }))

    setUploading(false)
    if (successCount > 0) fireCelebration()
  }

  const handleDelete = async (id) => {
    if (String(id).startsWith('optimistic-')) {
      setLocalDocs((prev) => prev.filter((d) => d.id !== id))
      return
    }
    try {
      await deleteDocument(id).unwrap()
      setLocalDocs((prev) => prev.filter((d) => d.id !== id))
      refetch()
    } catch {
      refetch()
    }
  }

  return (
    <AppShell>
      <PageWrapper className="h-full min-h-0 flex flex-col">
        <PageScrollLayout
          header={(
            <>
              <motion.div variants={itemVariants} className="flex items-start justify-between mb-7 gap-4">
                <div>
                  <h1 className="text-[22px] font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">
                    {t('documentsTitle')}
                  </h1>
                  <p className="text-[13px] text-zinc-400 dark:text-zinc-500 mt-0.5 hidden sm:block">
                    {t('documentsSubtitle')}
                  </p>
                </div>
                <motion.button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  className="
                    flex items-center gap-2 bg-zinc-700 dark:bg-zinc-700 text-white
                    text-[13px] font-semibold px-4 py-2 rounded-xl
                    hover:bg-zinc-800 dark:hover:bg-zinc-800
                    transition-colors duration-150 shadow-sm shrink-0
                  "
                >
                  <Upload className="w-3.5 h-3.5" strokeWidth={2.2} />
                  Upload
                </motion.button>
              </motion.div>

              <motion.div variants={itemVariants} className="relative mb-4">
                <Search
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500 pointer-events-none"
                  strokeWidth={2}
                />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t('searchDocuments') || 'Search documents…'}
                  className="
                    w-full pl-10 pr-4 py-2.5 border border-zinc-200 dark:border-zinc-700/70 rounded-xl
                    text-[13px] text-zinc-800 dark:text-zinc-100 bg-white dark:bg-white/[0.03]
                    placeholder-zinc-400 dark:placeholder-zinc-600
                    focus:outline-none focus:ring-2 focus:ring-zinc-300 dark:focus:ring-zinc-800/40
                    focus:border-zinc-400 dark:focus:border-zinc-700
                    transition-all duration-200
                  "
                />
              </motion.div>

              <motion.div variants={itemVariants} className="mb-5 flex flex-wrap items-center gap-2">
                {scopeButtons.map((btn) => {
                  const isActive = scopeFilter === btn.id
                  return (
                    <motion.button
                      key={btn.id}
                      type="button"
                      onClick={() => setScopeFilter(btn.id)}
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      className={`px-3 py-1.5 rounded-lg border text-[12px] font-semibold transition-all duration-150 ${
                        isActive
                          ? 'bg-zinc-700 text-white border-zinc-700 shadow-sm'
                          : 'bg-white text-zinc-600 border-zinc-200 hover:bg-zinc-50 hover:text-zinc-800 dark:bg-white/[0.03] dark:text-zinc-400 dark:border-zinc-700/70 dark:hover:bg-white/[0.06] dark:hover:text-zinc-200'
                      }`}
                    >
                      {btn.label}
                    </motion.button>
                  )
                })}
              </motion.div>
            </>
          )}
        >
          {isLoading && localDocs.length === 0 && (
            <div className="flex flex-col items-center justify-center py-24 gap-5">
              <LumaSpin size="md" />
            </div>
          )}

          {(!isLoading || localDocs.length > 0) && (
            <motion.div variants={itemVariants} className="space-y-5">
              {scopeFilter === 'all' && (tenantAndPrivateDocs.length > 0 || branchDocuments.length === 0) && (
                <div className="bg-white dark:bg-zinc-900/50 border border-zinc-200/80 dark:border-zinc-800/60 rounded-xl p-4 md:p-5 shadow-sm">
                  <DocumentTable
                    documents={tenantAndPrivateDocs}
                    onDelete={handleDelete}
                    onUpload={() => setModalOpen(true)}
                    onView={handleView}
                    onDownload={(doc) => setDownloadingDoc(doc)}
                  />
                </div>
              )}

              {scopeFilter === 'all' && branchDocuments.length > 0 && (
                <div className="bg-white dark:bg-zinc-900/50 border border-zinc-200/80 dark:border-zinc-800/60 rounded-xl p-4 md:p-5 shadow-sm">
                  <div className="mb-3">
                    <h2 className="text-[14px] font-semibold text-zinc-900 dark:text-zinc-100">
                      {t('branchLevelDocuments') || 'Branch-level documents'}
                    </h2>
                    <p className="text-[12px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {t('branchLevelDocumentsHint') || 'Uploaded by admins for this branch.'}
                    </p>
                  </div>
                  <DocumentTable
                    documents={branchDocuments}
                    onView={handleView}
                    onDownload={(doc) => setDownloadingDoc(doc)}
                  />
                </div>
              )}

              {scopeFilter === 'tenant' && (
                <div className="bg-white dark:bg-zinc-900/50 border border-zinc-200/80 dark:border-zinc-800/60 rounded-xl p-4 md:p-5 shadow-sm">
                  <DocumentTable
                    documents={tenantDocuments}
                    onDelete={handleDelete}
                    onUpload={() => setModalOpen(true)}
                    onView={handleView}
                    onDownload={(doc) => setDownloadingDoc(doc)}
                  />
                </div>
              )}

              {scopeFilter === 'private' && (
                <div className="bg-white dark:bg-zinc-900/50 border border-zinc-200/80 dark:border-zinc-800/60 rounded-xl p-4 md:p-5 shadow-sm">
                  <DocumentTable
                    documents={privateDocuments}
                    onDelete={handleDelete}
                    onUpload={() => setModalOpen(true)}
                    onView={handleView}
                    onDownload={(doc) => setDownloadingDoc(doc)}
                  />
                </div>
              )}

              {scopeFilter === 'branch' && (
                <div className="bg-white dark:bg-zinc-900/50 border border-zinc-200/80 dark:border-zinc-800/60 rounded-xl p-4 md:p-5 shadow-sm">
                  <div className="mb-3">
                    <h2 className="text-[14px] font-semibold text-zinc-900 dark:text-zinc-100">
                      {t('branchLevelDocuments') || 'Branch-level documents'}
                    </h2>
                    <p className="text-[12px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {t('branchLevelDocumentsHint') || 'Uploaded by admins for this branch.'}
                    </p>
                  </div>
                  <DocumentTable
                    documents={branchDocuments}
                    onView={handleView}
                    onDownload={(doc) => setDownloadingDoc(doc)}
                  />
                </div>
              )}
            </motion.div>
          )}
        </PageScrollLayout>
      </PageWrapper>

      <UploadModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onUpload={handleUpload}
        uploading={uploading}
        type="document"
        title="Upload documents"
        subtitle="Drag & drop or click to select files to upload"
        accept=".pdf,.docx,.md,.txt,.yaml,.png,.jpg,.jpeg,.jfif"
      />

      <PdfViewerModal
        documentId={viewingDoc?.id}
        filename={viewingDoc?.filename}
        scope={viewingDoc?.scope}
        isOpen={!!viewingDoc}
        onClose={() => setViewingDoc(null)}
      />
    </AppShell>
  )
}
