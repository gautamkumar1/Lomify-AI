'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { RefreshCw, Sparkles, X, CheckCircle2 } from 'lucide-react'
import Cookies from 'js-cookie'
import { API_BASE_URL } from '@/lib/ApiSlice'
import { redirectToAuthUnlessOnSignIn } from '@/lib/authRedirect'
import { LumaSpin } from '@/components/ui/luma-spin'

/**
 * Reads insights SSE stream: each event is `data: <json-stringified chunk>` or error object.
 * Returns assembled JSON text from the model.
 */
async function readInsightsSseStream(response, { signal } = {}) {
  if (!response.body) throw new Error('No response body')
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let carry = ''
  let assembled = ''

  const handlePayload = (payload) => {
    let parsed
    try {
      parsed = JSON.parse(payload)
    } catch {
      return
    }
    if (
      parsed &&
      typeof parsed === 'object' &&
      !Array.isArray(parsed) &&
      typeof parsed.code === 'string' &&
      typeof parsed.message === 'string'
    ) {
      throw new Error(parsed.message || parsed.code)
    }
    if (typeof parsed === 'string') {
      assembled += parsed
    }
  }

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')
      if (done) break
      carry += decoder.decode(value, { stream: true })

      let sep
      while ((sep = carry.indexOf('\n\n')) !== -1) {
        const block = carry.slice(0, sep)
        carry = carry.slice(sep + 2)
        for (const line of block.split('\n')) {
          if (line.startsWith('data: ')) handlePayload(line.slice(6))
        }
      }
    }
    carry += decoder.decode()
    if (carry) {
      for (const line of carry.split('\n')) {
        if (line.startsWith('data: ')) handlePayload(line.slice(6))
      }
    }
  } finally {
    reader.releaseLock?.()
  }

  const trimmed = assembled.trim()
  if (!trimmed) throw new Error('Empty insights response')
  return trimmed
}

function sentimentClass(overall) {
  const o = String(overall || '')
    .toLowerCase()
  if (o === 'positive')
    return 'border-emerald-500/35 bg-emerald-500/12 text-emerald-800 dark:text-emerald-200'
  if (o === 'negative')
    return 'border-red-500/35 bg-red-500/12 text-red-800 dark:text-red-200'
  if (o === 'mixed' || o === 'neutral')
    return 'border-amber-500/35 bg-amber-500/12 text-amber-900 dark:text-amber-100'
  return 'border-zinc-300 bg-zinc-100 text-zinc-800 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100'
}

function InsightsSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="space-y-2">
        <div className="h-4 w-24 rounded bg-zinc-200 dark:bg-zinc-700" />
        <div className="h-3 w-full rounded bg-zinc-100 dark:bg-zinc-800" />
        <div className="h-3 w-[92%] rounded bg-zinc-100 dark:bg-zinc-800" />
        <div className="h-3 w-4/5 rounded bg-zinc-100 dark:bg-zinc-800" />
      </div>
      <div className="space-y-2">
        <div className="h-4 w-32 rounded bg-zinc-200 dark:bg-zinc-700" />
        <div className="flex flex-wrap gap-2">
          <div className="h-7 w-20 rounded-full bg-zinc-100 dark:bg-zinc-800" />
          <div className="h-7 w-24 rounded-full bg-zinc-100 dark:bg-zinc-800" />
          <div className="h-7 w-16 rounded-full bg-zinc-100 dark:bg-zinc-800" />
        </div>
      </div>
    </div>
  )
}

export default function AudioInsightsModal({ documentId, isOpen, onClose }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [insights, setInsights] = useState(null)

  const abortRef = useRef(null)

  const authHeaders = useMemo(() => {
    const token = Cookies.get('access_token')
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }
  }, [])

  const fetchInsights = useCallback(
    async (regenerate) => {
      if (!documentId) return
      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller

      setLoading(true)
      setError(null)
      if (!regenerate) setInsights(null)

      try {
        const res = await fetch(`${API_BASE_URL}/audio/${documentId}/insights`, {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({ regenerate }),
          signal: controller.signal,
        })
        if (res.status === 401) {
          redirectToAuthUnlessOnSignIn({ notice: 'session_ended' })
          return
        }
        if (!res.ok) {
          let message = `Request failed (HTTP ${res.status})`
          try {
            const j = await res.json()
            message =
              j?.detail?.message ||
              (typeof j?.detail === 'string' ? j.detail : null) ||
              j?.message ||
              message
          } catch {
            /* ignore */
          }
          throw new Error(message)
        }

        const raw = await readInsightsSseStream(res, { signal: controller.signal })
        let parsed
        try {
          parsed = JSON.parse(raw)
        } catch {
          throw new Error('Could not parse insights JSON')
        }
        setInsights(parsed)
      } catch (e) {
        if (e?.name === 'AbortError') return
        setError(e?.message || 'Failed to load insights')
        setInsights(null)
      } finally {
        setLoading(false)
      }
    },
    [documentId, authHeaders]
  )

  useEffect(() => {
    if (!isOpen || !documentId) return
    fetchInsights(false)
    return () => {
      abortRef.current?.abort()
    }
  }, [isOpen, documentId, fetchInsights])

  useEffect(() => {
    const h = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    if (isOpen) window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [isOpen, onClose])

  const onRegenerate = () => fetchInsights(true)

  const onRetry = () => fetchInsights(false)

  if (!isOpen) return null

  const sentiment = insights?.sentiment

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close insights modal overlay"
        onClick={onClose}
        className="absolute inset-0 bg-black/40"
      />
      <div className="relative w-full max-w-2xl max-h-[85vh] flex flex-col rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-xl overflow-hidden">
        <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-4 border-b border-zinc-200 dark:border-zinc-700 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-violet-500/25 bg-violet-500/10">
              <Sparkles className="h-4 w-4 text-violet-600 dark:text-violet-300" strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                AI Insights
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Generated from your transcript
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onRegenerate}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-600 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Regenerate
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              aria-label="Close"
            >
              <X className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {loading && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-medium text-violet-600 dark:text-violet-300">
                <LumaSpin size="sm" />
                <span className="animate-pulse">Analyzing transcript…</span>
              </div>
              <InsightsSkeleton />
            </div>
          )}

          {!loading && error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 dark:border-red-900/50 dark:bg-red-950/40">
              <p className="text-sm font-semibold text-red-700 dark:text-red-300">
                Couldn&apos;t load insights
              </p>
              <p className="mt-1 text-sm text-red-600/90 dark:text-red-400/90">{error}</p>
              <button
                type="button"
                onClick={onRetry}
                className="mt-3 rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700"
              >
                Retry
              </button>
            </div>
          )}

          {!loading && !error && insights && (
            <div className="space-y-8">
              <section>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-2">
                  Summary
                </h4>
                <p className="text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
                  {insights.summary || '—'}
                </p>
              </section>

              <section>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-2">
                  Key topics
                </h4>
                <div className="flex flex-wrap gap-2">
                  {(insights.key_topics || []).length === 0 && (
                    <span className="text-sm text-zinc-500">—</span>
                  )}
                  {(insights.key_topics || []).map((t, i) => (
                    <span
                      key={`${t}-${i}`}
                      className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-medium text-zinc-800 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </section>

              <section>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-2">
                  Action items
                </h4>
                <ul className="space-y-2">
                  {(insights.action_items || []).length === 0 && (
                    <li className="text-sm text-zinc-500">—</li>
                  )}
                  {(insights.action_items || []).map((item, i) => (
                    <li
                      key={`${item}-${i}`}
                      className="flex gap-2 text-sm text-zinc-800 dark:text-zinc-200"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-2">
                  Sentiment
                </h4>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-4">
                  <span
                    className={`inline-flex w-fit shrink-0 rounded-lg border px-3 py-1 text-xs font-semibold capitalize ${sentimentClass(sentiment?.overall)}`}
                  >
                    {sentiment?.overall || '—'}
                  </span>
                  <p className="text-sm text-zinc-700 dark:text-zinc-300">
                    {sentiment?.explanation || '—'}
                  </p>
                </div>
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
