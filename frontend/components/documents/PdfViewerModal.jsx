'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Download, X } from 'lucide-react'
import Cookies from 'js-cookie'

import { getDocumentUrlEndpoint, getDocumentViewUrl } from '@/lib/ApiSlice'
import { redirectToAuthUnlessOnSignIn } from '@/lib/authRedirect'
import { LumaSpin } from '@/components/ui/luma-spin'

export default function PdfViewerModal({ documentId, filename, isOpen, onClose, scope }) {
  const [objectUrl, setObjectUrl] = useState(null)
  const [loading, setLoading] = useState(false)
  const [iframeLoaded, setIframeLoaded] = useState(false)
  const [error, setError] = useState(null)
  const [isSasUrl, setIsSasUrl] = useState(false)
  const revokeObjectUrlRef = useRef(null)

  const authHeaders = useMemo(() => {
    const token = Cookies.get('access_token')
    return {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      Accept: 'application/pdf',
    }
  }, [])

  useEffect(() => {
    if (!isOpen || !documentId) return

    let cancelled = false
    let localUrl = null
    let localIsSasUrl = false

    setLoading(true)
    setError(null)
    setObjectUrl(null)
    setIframeLoaded(false)
    setIsSasUrl(false)

    ;(async () => {
      try {
        if (scope === 'tenant' || scope === 'private' || scope === 'branch') {
          const res = await fetch(getDocumentUrlEndpoint(documentId), {
            credentials: 'include',
            headers: authHeaders,
          })

          if (res.status === 401) {
            redirectToAuthUnlessOnSignIn({ notice: 'session_ended' })
            return
          }

          if (!res.ok) {
            let message = `Failed to load document URL (HTTP ${res.status})`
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
          const sasUrl = payload?.url
          if (!sasUrl) throw new Error('Missing signed URL in response')

          if (cancelled) return

          if (revokeObjectUrlRef.current) {
            try {
              URL.revokeObjectURL(revokeObjectUrlRef.current)
            } catch {
              // ignore cleanup errors
            }
          }
          revokeObjectUrlRef.current = null
          localIsSasUrl = true
          setIsSasUrl(true)
          setObjectUrl(sasUrl)
          return
        }

        const res = await fetch(getDocumentViewUrl(documentId), {
          credentials: 'include',
          headers: authHeaders,
        })

        if (res.status === 401) {
          redirectToAuthUnlessOnSignIn({ notice: 'session_ended' })
          return
        }

        if (!res.ok) {
          let message = `Failed to load document (HTTP ${res.status})`
          try {
            const j = await res.json()
            message = j?.detail?.message || j?.detail || j?.message || message
          } catch {
            const t = await res.text().catch(() => '')
            if (t) message = t
          }
          throw new Error(message)
        }

        const contentType = res.headers.get('content-type') || ''
        if (!contentType.includes('application/pdf')) {
          throw new Error('Only PDF documents can be viewed inline')
        }

        const blob = await res.blob()
        localUrl = URL.createObjectURL(blob)

        if (cancelled) {
          URL.revokeObjectURL(localUrl)
          return
        }

        if (revokeObjectUrlRef.current) {
          try {
            URL.revokeObjectURL(revokeObjectUrlRef.current)
          } catch {
            // ignore cleanup errors
          }
        }
        revokeObjectUrlRef.current = localUrl
        setObjectUrl(localUrl)
      } catch (e) {
        if (!cancelled) setError(e?.message || 'Failed to load document')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()

    return () => {
      cancelled = true
      if (localUrl && !localIsSasUrl) URL.revokeObjectURL(localUrl)
    }
  }, [documentId, isOpen, authHeaders, scope])

  useEffect(() => {
    if (isOpen) return
    setError(null)
    setLoading(false)
    setIframeLoaded(false)
    setIsSasUrl(false)
    setObjectUrl((prev) => {
      if (prev && !isSasUrl) {
        try {
          URL.revokeObjectURL(prev)
        } catch {
          // ignore cleanup errors
        }
      }
      revokeObjectUrlRef.current = null
      return null
    })
  }, [isOpen, isSasUrl])

  useEffect(() => {
    if (!isOpen) return
    const h = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [isOpen, onClose])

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
            className="relative z-10 w-full max-w-5xl bg-white dark:bg-[#111115] border border-zinc-200/80 dark:border-white/8 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
            initial={{ opacity: 0, scale: 0.98, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 10 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            style={{ height: '85vh' }}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-4 border-b border-zinc-100 dark:border-white/[0.06]">
              <div className="min-w-0">
                <h2 className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                  {filename || 'Document'}
                </h2>
                <p className="text-[12px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Inline PDF viewer
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {isSasUrl && objectUrl && (
                  <a
                    href={objectUrl}
                    download={filename}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/8 transition-all shrink-0"
                    title="Download"
                  >
                    <Download className="w-4 h-4" strokeWidth={2} />
                  </a>
                )}
                <button
                  type="button"
                  onClick={close}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/8 transition-all shrink-0"
                >
                  <X className="w-4 h-4" strokeWidth={2} />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-hidden px-5 py-4">
              {loading && (
                <div className="flex items-center justify-center py-16">
                  <LumaSpin size="md" />
                </div>
              )}

              {!loading && error && (
                <div className="py-10">
                  <p className="text-sm font-semibold text-red-500">Failed to load PDF</p>
                  <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300 whitespace-pre-wrap">
                    {error}
                  </p>
                </div>
              )}

              {!loading && !error && objectUrl && (
                <div
                  className="w-full relative"
                  style={{ minHeight: '80vh', height: '100%' }}
                >
                  {!iframeLoaded && (
                    <div className="absolute left-0 top-0 right-0 px-5 py-4 flex items-center justify-center">
                      <LumaSpin size="md" />
                    </div>
                  )}

                  <iframe
                    src={isSasUrl ? objectUrl : `${objectUrl}#toolbar=0`}
                    title={filename || 'PDF document'}
                    type="application/pdf"
                    style={{ width: '100%', height: '100%', border: 'none', display: iframeLoaded ? 'block' : 'block' }}
                    onLoad={() => setIframeLoaded(true)}
                  />
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

