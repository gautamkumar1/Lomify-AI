'use client'

import { useState, useRef, useMemo, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import AppShell from '@/components/layout/AppShell'
import DocumentTable from '@/components/documents/DocumentTable'
import UploadModal from '@/components/ui/upload-modal'
import { useUploadAudioMutation, useGetAudioQuery, useDeleteAudioMutation } from '@/lib/ApiSlice'
import { Upload, Search } from 'lucide-react'
import { showError, showSuccess, errorFromAPI } from '@/lib/toast'
import { getToastMessage } from '@/lib/toastMessages'
import i18n from '@/lib/i18n'
import { LumaSpin } from '@/components/ui/luma-spin'
import { PageWrapper, itemVariants } from '@/components/ui/page-wrapper'
import { PageScrollLayout } from '@/components/ui/page-scroll-layout'
import { fireCelebration } from '@/lib/confetti'

const POLL_INTERVAL_MS = 3000

function normalizeAudio(doc) {
  return {
    id:          doc.id,
    name:        doc.filename,
    userId:      doc.user_id,
    scope:       doc.scope || 'private',
    status:      doc.status,
    chunks:      null,
    contentType: doc.content_type,
    fileSize:    doc.file_size || 0,
    uploaded:    doc.created_at.slice(0, 10),
  }
}

export default function AudioPage() {
  const { t } = useTranslation()
  const [search,    setSearch]    = useState('')
  const [localAudio, setLocalAudio] = useState([])
  const [modalOpen,  setModalOpen]  = useState(false)
  const [uploading,  setUploading]  = useState(false)

  const [uploadAudio] = useUploadAudioMutation()
  const [deleteAudio] = useDeleteAudioMutation()

  const [isTabVisible, setIsTabVisible] = useState(
    typeof document !== 'undefined' ? !document.hidden : true
  )
  const prevDataRef = useRef(undefined)

  useEffect(() => {
    const onVisibilityChange = () => setIsTabVisible(!document.hidden)
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => document.removeEventListener('visibilitychange', onVisibilityChange)
  }, [])

  const { data, isLoading, isError, refetch } = useGetAudioQuery(undefined, {
    pollingInterval: (() => {
      const prevData       = prevDataRef.current
      const prevServerAudio = (prevData?.audio_files ?? []).map(normalizeAudio)
      const prevServerIds   = new Set(prevServerAudio.map((d) => d.id))
      const prevAllAudio    = [
        ...localAudio.filter((d) => !prevServerIds.has(d.id)),
        ...prevServerAudio,
      ]
      const hasPendingOrProcessing = prevAllAudio.some(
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

  const serverAudio = useMemo(() => (data?.audio_files ?? []).map(normalizeAudio), [data])
  const serverIds   = new Set(serverAudio.map((d) => d.id))
  const allAudio    = [
    ...localAudio.filter((d) => !serverIds.has(d.id)),
    ...serverAudio,
  ]

  const filtered = allAudio.filter((d) =>
    d.name.toLowerCase().includes(search.toLowerCase())
  )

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
    setLocalAudio((prev) => [...optimistic, ...prev])

    let successCount = 0
    await Promise.all(fileArr.map(async (file, idx) => {
      const tempId = optimistic[idx].id
      try {
        const formData = new FormData()
        formData.append('file', file)
        formData.append('scope', scope)
        const result = await uploadAudio(formData)
        if (result.error) throw new Error(result.error.data?.detail || 'Upload failed')
        setLocalAudio((prev) => prev.filter((d) => d.id !== tempId))
        showSuccess('UPLOAD_SUCCESS', `${file.name} ${getToastMessage('UPLOAD_SUCCESS', i18n.language)}`)
        successCount++
        refetch()
      } catch (err) {
        setLocalAudio((prev) => prev.filter((d) => d.id !== tempId))
        showError('UPLOAD_FAILED', `${file.name}: ${err.message || getToastMessage('UPLOAD_FAILED', i18n.language)}`)
      }
    }))

    setUploading(false)
    if (successCount > 0) fireCelebration()
  }

  const handleDelete = async (id) => {
    if (String(id).startsWith('optimistic-')) {
      setLocalAudio((prev) => prev.filter((d) => d.id !== id))
      return
    }
    try {
      await deleteAudio(id).unwrap()
      setLocalAudio((prev) => prev.filter((d) => d.id !== id))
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
                    {t('audioTitle')}
                  </h1>
                  <p className="text-[13px] text-zinc-400 dark:text-zinc-500 mt-0.5 hidden sm:block">
                    {t('audioSubtitle')}
                  </p>
                </div>
                <motion.button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  className="
                    flex items-center gap-2 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900
                    text-[13px] font-semibold px-4 py-2 rounded-xl
                    hover:bg-zinc-700 dark:hover:bg-zinc-100
                    transition-colors duration-150 shadow-sm shrink-0
                  "
                >
                  <Upload className="w-3.5 h-3.5" strokeWidth={2.2} />
                  Upload
                </motion.button>
              </motion.div>

              <motion.div variants={itemVariants} className="relative mb-5">
                <Search
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500 pointer-events-none"
                  strokeWidth={2}
                />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t('searchAudio') || 'Search audio…'}
                  className="
                    w-full pl-10 pr-4 py-2.5 border border-zinc-200 dark:border-zinc-700/70 rounded-xl
                    text-[13px] text-zinc-800 dark:text-zinc-100 bg-white dark:bg-white/[0.03]
                    placeholder-zinc-400 dark:placeholder-zinc-600
                    focus:outline-none focus:ring-2 focus:ring-orange-200 dark:focus:ring-orange-900/40
                    focus:border-orange-300 dark:focus:border-orange-800
                    transition-all duration-200
                  "
                />
              </motion.div>
            </>
          )}
        >
          {isLoading && localAudio.length === 0 && (
            <div className="flex flex-col items-center justify-center py-24 gap-5">
              <LumaSpin size="md" />
            </div>
          )}

          {(!isLoading || localAudio.length > 0) && (
            <motion.div variants={itemVariants}>
              <div className="bg-white dark:bg-zinc-900/50 border border-zinc-200/80 dark:border-zinc-800/60 rounded-xl p-4 md:p-5 shadow-sm">
                <DocumentTable
                  documents={filtered}
                  onDelete={handleDelete}
                  onUpload={() => setModalOpen(true)}
                />
              </div>
            </motion.div>
          )}
        </PageScrollLayout>
      </PageWrapper>

      <UploadModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onUpload={handleUpload}
        uploading={uploading}
        type="audio"
        title="Upload audio files"
        subtitle="Drag & drop or click to select audio files"
        accept=".mp3,.wav,.mp4"
      />
    </AppShell>
  )
}
