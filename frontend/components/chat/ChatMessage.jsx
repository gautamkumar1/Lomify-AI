'use client'
// components/chat/ChatMessage.jsx

import { useState, useCallback, useRef, useEffect } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism'
import { useTranslation } from 'react-i18next'
import {
  Brain, CopyCheck, Copy, RotateCcw, Loader2,
  ChevronDown, FileText, Sparkles,
} from 'lucide-react'
import { useChat } from '@/lib/ChatContext'
import { useChatNotifications } from '@/lib/chatNotification'

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────
function formatTime(ts) {
  if (!ts) return ''
  const d = new Date(ts)
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

// ─────────────────────────────────────────────
// Code block with language label + copy button
// ─────────────────────────────────────────────
function CodeBlock({ children, className }) {
  const [copied, setCopied] = useState(false)
  const lang    = /language-(\w+)/.exec(className || '')?.[1] ?? 'text'
  const code    = String(children).replace(/\n$/, '')

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    })
  }, [code])

  return (
    <div className="my-3 rounded-xl overflow-hidden border border-white/10 dark:border-zinc-700">
      {/* Header bar */}
      <div className="flex items-center justify-between px-3.5 py-2 bg-[#1a1d23] dark:bg-[#0d1117]">
        <span className="text-[11px] font-mono text-zinc-400 uppercase tracking-wide">{lang}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1 text-[11px] text-zinc-400 hover:text-white transition-colors"
        >
          {copied
            ? <><CopyCheck className="w-3.5 h-3.5 text-emerald-400" /><span className="text-emerald-400">Copied</span></>
            : <><Copy className="w-3.5 h-3.5" /><span>Copy</span></>
          }
        </button>
      </div>
      {/* Code */}
      <SyntaxHighlighter
        language={lang}
        style={oneDark}
        customStyle={{ margin: 0, padding: '14px 16px', background: '#0d1117', fontSize: '12.5px', lineHeight: '1.6' }}
        showLineNumbers={code.split('\n').length > 5}
        lineNumberStyle={{ color: '#404040', fontSize: '11px', minWidth: '2.2em' }}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  )
}

// ─────────────────────────────────────────────
// Inline code
// ─────────────────────────────────────────────
function InlineCode({ children }) {
  return (
    <code className="px-1.5 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-700/80 text-zinc-700 dark:text-zinc-200 text-[0.83em] font-mono border border-zinc-200 dark:border-zinc-600">
      {children}
    </code>
  )
}

// ─────────────────────────────────────────────
// Sources section
// ─────────────────────────────────────────────
function SourcesSection({ sources, t }) {
  const [open, setOpen] = useState(false)
  if (!sources?.length) return null

  return (
    <div className="mt-3 pt-3 border-t border-zinc-100 dark:border-zinc-700/60">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1.5 text-[11.5px] text-zinc-400 dark:text-zinc-500 hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors font-medium"
      >
        <FileText className="w-3.5 h-3.5" />
        {t('groundedIn')} {sources.length} {t('sources')}
        <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="flex flex-wrap gap-1.5 mt-2.5">
          {sources.map((src) => (
            <span
              key={src}
              className="inline-flex items-center gap-1 px-2 py-1 bg-zinc-100 dark:bg-zinc-700/70 text-zinc-600 dark:text-zinc-300 text-[11px] rounded-lg font-mono truncate max-w-[180px] border border-zinc-200 dark:border-zinc-600"
              title={src}
            >
              <FileText className="w-2.5 h-2.5 shrink-0 text-zinc-400" />
              {src}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────
// Action toolbar (hover)
// ─────────────────────────────────────────────
function ActionBar({ onCopy, copied, onRegenerate, isStreaming, t }) {
  return (
    <div className="flex items-center gap-0.5 mt-2.5 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
      <button
        type="button"
        onClick={onCopy}
        title={t('copy')}
        className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11.5px] text-zinc-400 dark:text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-all"
      >
        {copied
          ? <CopyCheck className="w-3.5 h-3.5 text-emerald-500" />
          : <Copy className="w-3.5 h-3.5" />
        }
        <span>{copied ? 'Copied' : t('copy')}</span>
      </button>

      <button
        type="button"
        title={t('regenerate')}
        onClick={onRegenerate}
        disabled={isStreaming}
        className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11.5px] text-zinc-400 dark:text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
      >
        {isStreaming
          ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
          : <RotateCcw className="w-3.5 h-3.5" />
        }
        <span>{t('regenerate')}</span>
      </button>
    </div>
  )
}

// ─────────────────────────────────────────────
// Thinking animation
// ─────────────────────────────────────────────
function ThinkingBubble() {
  return (
    <div className="flex justify-start mb-6 px-2 md:px-0">
      <div className="flex items-start gap-3">
        {/* Avatar */}
        <div className="w-7 h-7 rounded-full bg-zinc-100 dark:bg-zinc-700 flex items-center justify-center shrink-0 mt-0.5 ring-1 ring-zinc-200 dark:ring-zinc-600">
          <Sparkles className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" strokeWidth={1.8} />
        </div>
        <div className="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-2xl rounded-tl-sm px-4 py-3.5 shadow-sm">
          <div className="flex items-center gap-1">
            {[0, 150, 300].map((delay) => (
              <span
                key={delay}
                className="w-2 h-2 rounded-full bg-zinc-300 dark:bg-zinc-500"
                style={{ animation: `bounce 1.2s ease-in-out ${delay}ms infinite` }}
              />
            ))}
          </div>
          <style>{`
            @keyframes bounce {
              0%, 60%, 100% { transform: translateY(0) }
              30%            { transform: translateY(-5px) }
            }
          `}</style>
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────
export default function ChatMessage({ message, isStreaming, isAwaitingFirstToken }) {
  const { t }                                  = useTranslation()
  const { regenerateMessage, activeSession }   = useChat()
  const [copied, setCopied]                    = useState(false)
  const { notify } = useChatNotifications()
const prevStreaming = useRef(isStreaming)

useEffect(() => {
  // Fires when streaming transitions from true → false (response just finished)
  if (prevStreaming.current === true && isStreaming === false && message.role === 'assistant') {
    notify(message.content)
  }
  prevStreaming.current = isStreaming
}, [isStreaming, message.content, message.role, notify])

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(message.content).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    })
  }, [message.content])

  // ── Thinking state ──────────────────────────
  if (isAwaitingFirstToken) return <ThinkingBubble />

  // ── User bubble ─────────────────────────────
  if (message.role === 'user') {
    return (
      <div className="flex justify-end mb-6 px-2 md:px-0">
        <div className="flex flex-col items-end gap-1 max-w-[85%] md:max-w-[60%]">
          <div className="w-fit bg-zinc-900 dark:bg-zinc-700 text-white rounded-2xl rounded-tr-sm px-4 py-3 text-[14px] leading-relaxed shadow-sm">
            {message.content}
          </div>
          {message.timestamp && (
            <span className="text-[10.5px] text-zinc-400 dark:text-zinc-500 px-1">
              {formatTime(message.timestamp)}
            </span>
          )}
        </div>
      </div>
    )
  }

  // ── Assistant bubble ─────────────────────────
  return (
    <div className="flex justify-start mb-6 px-2 md:px-0">
      <div className="flex items-start gap-3 max-w-[92%] md:max-w-[80%]">

        {/* Avatar */}
        <div className="w-7 h-7 rounded-full bg-zinc-100 dark:bg-zinc-700 flex items-center justify-center shrink-0 mt-1 ring-1 ring-zinc-200 dark:ring-zinc-600">
          <Sparkles className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" strokeWidth={1.8} />
        </div>

        {/* Bubble */}
        <div className="group flex-1 min-w-0">
          <div className="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-2xl rounded-tl-sm px-4 md:px-5 py-4 shadow-sm">

            {/* Markdown content */}
            <div className="text-[14px] text-zinc-800 dark:text-zinc-100 leading-relaxed">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  p:    ({ children }) => <p className="mb-3 last:mb-0 leading-relaxed">{children}</p>,
                  ul:   ({ children }) => <ul className="list-disc pl-5 mb-3 last:mb-0 space-y-1.5">{children}</ul>,
                  ol:   ({ children }) => <ol className="list-decimal pl-5 mb-3 last:mb-0 space-y-1.5">{children}</ol>,
                  li:   ({ children }) => <li className="leading-relaxed">{children}</li>,
                  h1:   ({ children }) => <h1 className="text-lg font-bold text-zinc-900 dark:text-white mb-2 mt-4 first:mt-0">{children}</h1>,
                  h2:   ({ children }) => <h2 className="text-base font-semibold text-zinc-900 dark:text-white mb-2 mt-3 first:mt-0">{children}</h2>,
                  h3:   ({ children }) => <h3 className="text-[14px] font-semibold text-zinc-800 dark:text-zinc-100 mb-1.5 mt-3 first:mt-0">{children}</h3>,
                  blockquote: ({ children }) => (
                    <blockquote className="border-l-2 border-zinc-200 dark:border-zinc-600 pl-4 my-3 text-zinc-500 dark:text-zinc-400 italic">
                      {children}
                    </blockquote>
                  ),
                  hr: () => <hr className="my-4 border-zinc-100 dark:border-zinc-700" />,
                  a: ({ children, href }) => (
                    <a href={href} className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:text-blue-700 dark:hover:text-blue-300 transition-colors" target="_blank" rel="noopener noreferrer">
                      {children}
                    </a>
                  ),
                  code: ({ inline, className, children }) =>
                    inline
                      ? <InlineCode>{children}</InlineCode>
                      : <CodeBlock className={className}>{children}</CodeBlock>,
                  pre: ({ children }) => <>{children}</>,
                  table: ({ children }) => (
                    <div className="overflow-x-auto my-3 rounded-xl border border-zinc-200 dark:border-zinc-700">
                      <table className="w-full text-[13px]">{children}</table>
                    </div>
                  ),
                  thead: ({ children }) => <thead className="bg-zinc-50 dark:bg-zinc-700/50">{children}</thead>,
                  th: ({ children }) => <th className="px-3 py-2 text-left text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wide border-b border-zinc-200 dark:border-zinc-700">{children}</th>,
                  td: ({ children }) => <td className="px-3 py-2 text-zinc-700 dark:text-zinc-300 border-b border-zinc-100 dark:border-zinc-700/50 last:border-0">{children}</td>,
                }}
              >
                {message.content || ''}
              </ReactMarkdown>

              {/* Streaming cursor */}
              {isStreaming && (
                <span className="inline-block w-0.5 h-[1em] bg-zinc-400 dark:bg-zinc-500 ml-0.5 align-middle animate-pulse rounded-full" />
              )}
            </div>

            {/* Sources */}
            <SourcesSection sources={message.sources} t={t} />

            {/* Memory context */}
            {message.memoryContextUsed && (
              <div className="flex items-center gap-1.5 mt-2.5 pt-2.5 border-t border-zinc-100 dark:border-zinc-700/60 text-[11.5px] text-zinc-400 dark:text-zinc-500">
                <Brain className="w-3.5 h-3.5" />
                {t('memoryContextUsed')}
              </div>
            )}
          </div>

          {/* Action bar — hover only, outside bubble */}
          {!isStreaming && (
            <ActionBar
              onCopy={handleCopy}
              copied={copied}
              onRegenerate={() => regenerateMessage(message.id)}
              isStreaming={activeSession?.isStreaming}
              t={t}
            />
          )}

          {/* Timestamp */}
          {message.timestamp && (
            <span className="block text-[10.5px] text-zinc-400 dark:text-zinc-500 mt-1 px-1 opacity-0 group-hover:opacity-100 transition-opacity">
              {formatTime(message.timestamp)}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}