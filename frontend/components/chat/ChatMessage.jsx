'use client'
// components/chat/ChatMessage.jsx

import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useTranslation } from 'react-i18next'
import { Brain, CopyCheck, Files, Undo2, Loader2 } from 'lucide-react'
import { useChat } from '@/lib/ChatContext'

export default function ChatMessage({ message, isStreaming, isAwaitingFirstToken }) {
  const { t } = useTranslation()
  const { regenerateMessage, activeSession } = useChat()
  const [sourcesOpen, setSourcesOpen] = useState(false)
  const [copied, setCopied]           = useState(false)

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    })
  }

  // ── User bubble ────────────────────────────────────────────────────────────
  if (message.role === 'user') {
    return (
      <div className="flex justify-end mb-4 px-2 md:px-0">
        <div className="max-w-[85%] md:max-w-[60%] bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-2xl rounded-tr-sm px-4 py-3 text-sm text-gray-800 dark:text-zinc-100 shadow-sm">
          {message.content}
        </div>
      </div>
    )
  }

  // ── Waiting for first token ────────────────────────────────────────────────
  if (isAwaitingFirstToken) {
    return (
      <div className="flex justify-start mb-4 px-2 md:px-0">
        <div className="bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-2xl rounded-tl-sm px-4 py-4 shadow-sm">
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-gray-400 dark:bg-zinc-500 animate-bounce [animation-delay:0ms]" />
            <span className="w-1.5 h-1.5 rounded-full bg-gray-400 dark:bg-zinc-500 animate-bounce [animation-delay:150ms]" />
            <span className="w-1.5 h-1.5 rounded-full bg-gray-400 dark:bg-zinc-500 animate-bounce [animation-delay:300ms]" />
          </div>
        </div>
      </div>
    )
  }

  // ── Assistant bubble ───────────────────────────────────────────────────────
  return (
    <div className="flex justify-start mb-4 px-2 md:px-0">
      <div className="max-w-[92%] md:max-w-[78%] bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-2xl rounded-tl-sm px-4 md:px-5 py-4 shadow-sm">

        {/* Content */}
        <div className="text-sm text-gray-800 dark:text-zinc-100">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              p: ({ children }) => <p className="mb-2.5 last:mb-0 leading-relaxed">{children}</p>,
              ul: ({ children }) => <ul className="list-disc pl-5 mb-2.5 last:mb-0 space-y-1">{children}</ul>,
              ol: ({ children }) => <ol className="list-decimal pl-5 mb-2.5 last:mb-0 space-y-1">{children}</ol>,
              li: ({ children }) => <li className="leading-relaxed">{children}</li>,
              code: ({ children }) => (
                <code className="px-1 py-0.5 rounded bg-gray-100 dark:bg-zinc-700 text-[0.85em]">
                  {children}
                </code>
              ),
              pre: ({ children }) => (
                <pre className="my-2 overflow-x-auto rounded bg-gray-100 dark:bg-zinc-900 p-3 text-[0.85em]">
                  {children}
                </pre>
              ),
              a: ({ children, href }) => (
                <a
                  href={href}
                  className="text-blue-600 dark:text-blue-400 underline"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {children}
                </a>
              ),
            }}
          >
            {message.content || ''}
          </ReactMarkdown>
          {/* Blinking cursor while streaming */}
          {isStreaming && (
            <span className="inline-block w-0.5 h-4 bg-gray-500 dark:bg-zinc-400 ml-0.5 align-middle animate-pulse" />
          )}
        </div>

        {/* Sources / memory */}
        {(message.sources?.length > 0 || message.memoryContextUsed) && (
          <div className="mt-3 pt-3 border-t border-gray-100 dark:border-zinc-700 space-y-2">
            {message.sources?.length > 0 && (
              <div>
                <button
                  type="button"
                  onClick={() => setSourcesOpen((o) => !o)}
                  className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-zinc-400 hover:text-gray-700 dark:hover:text-zinc-300 transition-colors"
                >
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path d="M1.5 2h9M1.5 5h7M1.5 8h5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                  </svg>
                  {t('groundedIn')} {message.sources.length} {t('sources')}
                  <svg width="11" height="11" viewBox="0 0 11 11" fill="none" className={`transition-transform ${sourcesOpen ? 'rotate-180' : ''}`}>
                    <path d="M2 4l3.5 3L9 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                  </svg>
                </button>
                {sourcesOpen && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {message.sources.map((src) => (
                      <span key={src} className="px-2 py-0.5 bg-gray-100 dark:bg-zinc-700 text-gray-600 dark:text-zinc-300 text-xs rounded-full font-mono truncate max-w-[160px]">
                        {src}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
            {message.memoryContextUsed && (
              <div className="flex items-center gap-1.5 text-xs text-gray-400 dark:text-zinc-500">
                <Brain className="w-3 h-3" />
                {t('memoryContextUsed')}
              </div>
            )}
          </div>
        )}

        {/* Action buttons — hidden while this message is streaming */}
        {!isStreaming && (
          <div className="flex items-center gap-2 mt-3">
            <button
              type="button"
              onClick={handleCopy}
              title={t('copy')}
              className="flex items-center gap-1 text-xs text-gray-400 dark:text-zinc-500 hover:text-gray-600 dark:hover:text-zinc-300 transition-colors"
            >
              {copied ? <CopyCheck className="w-3.5 h-3.5" /> : <Files className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              title={t('regenerate')}
              onClick={() => regenerateMessage(message.id)}
              disabled={activeSession?.isStreaming}
              className="text-gray-400 dark:text-zinc-500 hover:text-gray-600 dark:hover:text-zinc-300 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {activeSession?.isStreaming
                ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                : <Undo2 className="w-3.5 h-3.5" />
              }
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
