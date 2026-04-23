'use client'

import { useState, useRef, useMemo, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import AppShell from '@/components/layout/AppShell'
import DocumentTable from '@/components/documents/DocumentTable'
import { useGetAudioQuery, useDeleteAudioMutation } from '@/lib/ApiSlice'
import { Search, Mic, Square } from 'lucide-react'
import Cookies from 'js-cookie'
import toast from 'react-hot-toast'
import { errorFromAPI, showError } from '@/lib/toast'
import { redirectToAuthUnlessOnSignIn } from '@/lib/authRedirect'
import { LumaSpin } from '@/components/ui/luma-spin'
import { PageWrapper, itemVariants } from '@/components/ui/page-wrapper'
import { PageScrollLayout } from '@/components/ui/page-scroll-layout'
import AudioTranscriptModal from '@/components/audio/AudioTranscriptModal'

const POLL_INTERVAL_MS = 3000

const _apiRoot = (process.env.NEXT_PUBLIC_API_URL || '').trim().replace(/\/+$/, '')
if (!_apiRoot) {
  throw new Error('NEXT_PUBLIC_API_URL is required (e.g. https://<backend-host>)')
}
const API_BASE = (_apiRoot.endsWith('/api/v1') ? _apiRoot : `${_apiRoot}/api/v1`)

function redirectIfUnauthorized(res) {
  if (res.status === 401) {
    redirectToAuthUnlessOnSignIn({ notice: 'session_ended' })
    return true
  }
  return false
}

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
  const [viewingDoc, setViewingDoc] = useState(null)

  const [isRecording, setIsRecording] = useState(false)
  const [isTranscribing, setIsTranscribing] = useState(false)
  const [recordingSeconds, setRecordingSeconds] = useState(0)
  const mediaRecorderRef = useRef(null)
  const audioChunksRef = useRef([])
  const timerRef = useRef(null)

  function getAuthHeadersFormData() {
    const token = Cookies.get('access_token')
    return token ? { Authorization: `Bearer ${token}` } : {}
  }

  function formatTime(seconds) {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0')
    const s = (seconds % 60).toString().padStart(2, '0')
    return `${m}:${s}`
  }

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

  const handleView = (doc) => {
    setViewingDoc(doc)
  }

  useEffect(() => {
    if (isRecording) {
      setRecordingSeconds(0)
      timerRef.current = setInterval(() => setRecordingSeconds((s) => s + 1), 1000)
    } else {
      clearInterval(timerRef.current)
      setRecordingSeconds(0)
    }
    return () => clearInterval(timerRef.current)
  }, [isRecording])

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const preferredMime = MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : ''
      const mediaRecorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream)
      mediaRecorderRef.current = mediaRecorder
      audioChunksRef.current = []

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data)
      }

      mediaRecorder.start()
      setIsRecording(true)
    } catch (err) {
      showError('MIC_ERROR', 'Microphone access denied or unavailable.')
    }
  }, [])

  const stopRecording = useCallback(() => {
    const mediaRecorder = mediaRecorderRef.current
    if (!mediaRecorder || mediaRecorder.state === 'inactive') return

    mediaRecorder.onstop = async () => {
      mediaRecorder.stream.getTracks().forEach((t) => t.stop())

      const mimeType = mediaRecorderRef.current?.mimeType || 'audio/webm'
      const ext = mimeType.includes('mp4') || mimeType.includes('m4a') ? '.m4a' : '.webm'
      const audioBlob = new Blob(audioChunksRef.current, { type: mimeType })
      const filename  = `recording-${Date.now()}${ext}`
      const formData  = new FormData()
      formData.append('file', audioBlob, filename)
      formData.append('scope', 'private')

      setIsRecording(false)
      setIsTranscribing(true)

      try {
        const uploadRes = await fetch(`${API_BASE}/audio/upload`, {
          method:  'POST',
          headers: getAuthHeadersFormData(),
          body:    formData,
        })
        if (redirectIfUnauthorized(uploadRes)) return
        if (!uploadRes.ok) throw new Error(`Upload failed (${uploadRes.status})`)
        const { document_id } = await uploadRes.json()

        const MAX_POLLS = 60
        const POLL_MS = 3000
        let transcript = null

        for (let i = 0; i < MAX_POLLS; i++) {
          await new Promise((r) => setTimeout(r, POLL_MS))
          const pollRes = await fetch(`${API_BASE}/audio/${document_id}/transcript`, {
            headers: { ...getAuthHeadersFormData(), 'Content-Type': 'application/json' },
          })
          if (pollRes.status === 200) {
            const data = await pollRes.json()
            transcript = data.transcript
            break
          }
          if (pollRes.status !== 409) {
            if (redirectIfUnauthorized(pollRes)) return
            throw new Error(`Unexpected status ${pollRes.status} while polling transcript`)
          }
        }

        if (!transcript) throw new Error('Transcription timed out. Please try again.')

        toast.success('Recording saved — ask about it in Chat!')
        refetch()
      } catch (err) {
        showError('TRANSCRIPTION_FAILED', err.message || 'Recording failed. Please try again.')
      } finally {
        setIsTranscribing(false)
        audioChunksRef.current = []
        mediaRecorderRef.current = null
      }
    }

    mediaRecorder.stop()
  }, [refetch])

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
              </motion.div>

              <motion.div variants={itemVariants} className="mb-5">
                {isRecording ? (
                  <div className="w-full max-w-3xl mx-auto">
                    <div className="relative rounded-3xl border border-zinc-300 dark:border-zinc-800/50 bg-white dark:bg-[#2f2f2f] shadow-lg px-5 py-4 flex items-center gap-4">

                      <div className="relative flex items-center justify-center shrink-0">
                        <motion.div
                          animate={{ scale: [1, 1.4, 1], opacity: [1, 0.4, 1] }}
                          transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
                          className="absolute w-5 h-5 rounded-full bg-red-400/30"
                        />
                        <div className="w-2.5 h-2.5 rounded-full bg-red-500 relative z-10" />
                      </div>

                      <span className="text-[13px] font-medium text-zinc-500 dark:text-zinc-400">
                        Recording
                      </span>

                      <span className="text-[15px] font-semibold text-zinc-700 dark:text-zinc-500 tabular-nums ml-auto">
                        {formatTime(recordingSeconds)}
                      </span>

                      <button
                        type="button"
                        onClick={stopRecording}
                        title="Stop recording"
                        className="
                          flex items-center gap-2 px-4 py-2 rounded-2xl
                          bg-zinc-700 hover:bg-zinc-800
                          text-white text-[13px] font-semibold
                          transition-colors duration-150 shrink-0
                        "
                      >
                        <Square size={12} fill="currentColor" />
                        Stop
                      </button>

                    </div>
                  </div>
                ) : isTranscribing ? (
                  <div className="w-full max-w-3xl mx-auto">
                    <div className="relative rounded-3xl border border-zinc-300 dark:border-zinc-800/50 bg-white dark:bg-[#2f2f2f] shadow-lg px-5 py-4 flex items-center gap-4">

                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                        className="w-4 h-4 rounded-full border-2 border-zinc-300 dark:border-zinc-800 border-t-zinc-700 shrink-0"
                      />

                      <div className="flex items-center gap-1">
                        <span className="text-[14px] font-medium text-zinc-600 dark:text-zinc-300">
                          Transcribing
                        </span>
                        {[0, 1, 2].map((i) => (
                          <motion.span
                            key={i}
                            className="w-1 h-1 rounded-full bg-zinc-700 inline-block"
                            animate={{ opacity: [0.2, 1, 0.2] }}
                            transition={{
                              duration: 1,
                              repeat: Infinity,
                              delay: i * 0.2,
                              ease: 'easeInOut',
                            }}
                          />
                        ))}
                      </div>

                      <span className="ml-auto text-[12px] text-zinc-400 dark:text-zinc-600">
                        Processing audio...
                      </span>

                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={startRecording}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-700 hover:bg-zinc-800 text-white text-[13px] font-semibold transition-colors duration-150"
                  >
                    <Mic size={16} />
                    Start Recording
                  </button>
                )}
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
                    focus:outline-none focus:ring-2 focus:ring-zinc-300 dark:focus:ring-zinc-800/40
                    focus:border-zinc-400 dark:focus:border-zinc-700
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
                  onUpload={undefined}
                  onView={handleView}
                />
              </div>
            </motion.div>
          )}
        </PageScrollLayout>
      </PageWrapper>
      <AudioTranscriptModal
        documentId={viewingDoc?.id}
        filename={viewingDoc?.name}
        status={viewingDoc?.status}
        isOpen={!!viewingDoc}
        onClose={() => setViewingDoc(null)}
      />
    </AppShell>
  )
}
