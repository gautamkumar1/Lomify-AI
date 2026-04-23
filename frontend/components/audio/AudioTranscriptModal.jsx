'use client'

import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X, Mic, Copy, Check, Sparkles } from 'lucide-react'
import Cookies from 'js-cookie'
import { API_BASE_URL } from '@/lib/ApiSlice'
import { redirectToAuthUnlessOnSignIn } from '@/lib/authRedirect'
import { LumaSpin } from '@/components/ui/luma-spin'
import AudioInsightsModal from '@/components/audio/AudioInsightsModal'

export default function AudioTranscriptModal({
  documentId,
  filename,
  status,
  isOpen,
  onClose,
}) {
  const [transcript, setTranscript] = useState(null)
  const [loading, setLoading]       = useState(false)
  const [error, setError]           = useState(null)
  const [copied, setCopied]         = useState(false)
  const [insightsOpen, setInsightsOpen] = useState(false)

  const authHeaders = useMemo(() => {
    const token = Cookies.get('access_token')
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }
  }, [])

  useEffect(() => {
    if (!isOpen || !documentId) return
    let cancelled = false

    setLoading(true)
    setError(null)
    setTranscript(null)

    ;(async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/audio/${documentId}/transcript`, {
          headers: authHeaders,
        })
        if (res.status === 401) {
          redirectToAuthUnlessOnSignIn({ notice: 'session_ended' })
          return
        }
        if (!res.ok) {
          let message = `Failed to load transcript (HTTP ${res.status})`
          try {
            const j = await res.json()
            message = j?.detail?.message || j?.detail || j?.message || message
          } catch {}
          throw new Error(message)
        }
        const data = await res.json()
        if (!cancelled) setTranscript(data.transcript)
      } catch (e) {
        if (!cancelled) setError(e?.message || 'Failed to load transcript')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()

    return () => { cancelled = true }
  }, [documentId, isOpen, authHeaders])

  useEffect(() => {
    if (!isOpen) {
      setError(null)
      setLoading(false)
      setTranscript(null)
      setCopied(false)
      setInsightsOpen(false)
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return
    const h = (e) => {
      if (e.key !== 'Escape') return
      if (insightsOpen) setInsightsOpen(false)
      else onClose?.()
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [isOpen, onClose, insightsOpen])

  const handleCopy = async () => {
    if (!transcript) return
    try {
      await navigator.clipboard.writeText(transcript)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }

  const close = () => onClose?.()

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          {/* Backdrop */}
          <motion.div
            className="absolute inset-0 bg-black/65 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={close}
          />

          {/* Panel */}
          <motion.div
            role="dialog"
            aria-modal="true"
            className="relative z-10 w-full max-w-3xl bg-white dark:bg-[#111115] border border-zinc-200/80 dark:border-white/8 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
            initial={{ opacity: 0, scale: 0.98, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 10 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            style={{ height: '80vh' }}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-4 border-b border-zinc-100 dark:border-white/[0.06]">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-zinc-700/10 border border-zinc-700/20 flex items-center justify-center shrink-0">
                  <Mic className="w-4 h-4 text-zinc-700" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <h2 className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                    {filename || 'Recording'}
                  </h2>
                  <p className="text-[12px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Transcript
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {status === 'READY' && (
                  <button
                    type="button"
                    onClick={() => setInsightsOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium text-violet-600 dark:text-violet-300 hover:bg-violet-500/10 border border-violet-500/25 dark:border-violet-400/20 transition-all"
                  >
                    <Sparkles className="w-3.5 h-3.5" strokeWidth={2} />
                    AI Insights
                  </button>
                )}
                {/* Copy button */}
                {transcript && (
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/8 border border-zinc-200 dark:border-white/8 transition-all"
                  >
                    {copied
                      ? <><Check className="w-3.5 h-3.5 text-emerald-500" /> Copied</>
                      : <><Copy className="w-3.5 h-3.5" /> Copy</>
                    }
                  </button>
                )}

                {/* Close button */}
                <button
                  type="button"
                  onClick={close}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/8 transition-all"
                >
                  <X className="w-4 h-4" strokeWidth={2} />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {loading && (
                <div className="flex items-center justify-center py-16">
                  <LumaSpin size="md" />
                </div>
              )}

              {!loading && error && (
                <div className="py-10">
                  <p className="text-sm font-semibold text-red-500">Failed to load transcript</p>
                  <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300 whitespace-pre-wrap">
                    {error}
                  </p>
                </div>
              )}

              {!loading && !error && transcript && (
                <p className="text-[14.5px] leading-[1.9] text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap">
                  {transcript}
                </p>
              )}

              {!loading && !error && !transcript && (
                <div className="flex flex-col items-center justify-center py-20 gap-3">
                  <Mic className="w-8 h-8 text-zinc-600" strokeWidth={1.4} />
                  <p className="text-[13px] text-zinc-500">No transcript available</p>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
      <AudioInsightsModal
        documentId={documentId}
        isOpen={insightsOpen}
        onClose={() => setInsightsOpen(false)}
      />
    </AnimatePresence>
  )
}

