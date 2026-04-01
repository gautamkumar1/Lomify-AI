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
  ThumbsUp,
  ThumbsDown,
} from 'lucide-react'
import { useChat } from '@/lib/ChatContext'
import { useChatNotifications } from '@/lib/chatNotification'

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────
function formatTime(ts) {
  if (!ts) return ''
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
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
    <div className="my-4 rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-700">
      <div className="flex items-center justify-between px-4 py-2 bg-zinc-50 dark:bg-zinc-800 border-b border-zinc-200 dark:border-zinc-700">
        <span className="text-[11px] font-mono text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">{lang}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1.5 text-[11.5px] text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors"
        >
          {copied
            ? <><CopyCheck className="w-3.5 h-3.5 text-emerald-500" /><span className="text-emerald-500">Copied</span></>
            : <><Copy className="w-3.5 h-3.5" /><span>Copy code</span></>
          }
        </button>
      </div>
      {/* Code */}
      <SyntaxHighlighter
        language={lang}
        style={oneDark}
        customStyle={{ margin: 0, padding: '16px 20px', background: '#0d1117', fontSize: '13px', lineHeight: '1.65' }}
        showLineNumbers={code.split('\n').length > 5}
        lineNumberStyle={{ color: '#3d3d3d', fontSize: '11.5px', minWidth: '2.4em' }}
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
    <div className="mt-4 pt-4 border-t border-zinc-100 dark:border-zinc-800">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1.5 text-[12px] text-zinc-400 dark:text-zinc-500 hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors font-medium"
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
              title={src}
              className="inline-flex items-center gap-1 px-2 py-1 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 text-[11.5px] rounded-lg font-mono truncate max-w-[180px] border border-zinc-200 dark:border-zinc-700"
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
    <div className="flex justify-start mb-8 px-2 md:px-0">
      <div className="flex items-center gap-2.5 text-sm text-zinc-400 dark:text-zinc-500">
        <Sparkles className="w-4 h-4 animate-pulse" strokeWidth={1.8} />
        <div className="flex items-center gap-1">
          {[0, 120, 240].map((delay) => (
            <span
              key={delay}
              className="w-1.5 h-1.5 rounded-full bg-zinc-300 dark:bg-zinc-600"
              style={{ animation: `thinking-bounce 1.2s ease-in-out ${delay}ms infinite` }}
            />
          ))}
        </div>
        <style>{`
          @keyframes thinking-bounce {
            0%, 60%, 100% { transform: translateY(0); opacity: 0.5; }
            30% { transform: translateY(-4px); opacity: 1; }
          }
        `}</style>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────
export default function ChatMessage({
  message,
  isStreaming,
  isAwaitingFirstToken,
  fontSize = '16px',
  fontFamily = 'inherit',
}) {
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
      <div className="flex justify-end mb-6 px-2 md:px-0 w-full min-w-0">
        <div className="flex flex-col items-end gap-1.5 w-full max-w-[min(92%,42rem)] sm:max-w-[min(90%,44rem)]">
          <div
            className="
              bg-[#d37a24] text-white
              font-medium rounded-tl-xl rounded-bl-xl rounded-br-xl rounded-tr-none
              px-5 py-3.5 leading-relaxed shadow-sm whitespace-pre-wrap
            "
            style={{ fontSize, fontFamily }}
          >
            {message.content}
          </div>
          {message.timestamp && (
            <span className="text-[11px] text-zinc-400 dark:text-zinc-500 px-1">
              {formatTime(message.timestamp)}
            </span>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="mb-10 px-2 md:px-0 group">
      <div className="pl-7 text-[16px] font-medium text-zinc-800 dark:text-zinc-100">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              p: ({ children }) => (
                <p className="mb-4 last:mb-0 leading-[1.75]">{children}</p>
              ),
              ul: ({ children }) => (
                <ul className="mb-4 last:mb-0 pl-0 space-y-2 list-none">{children}</ul>
              ),
              ol: ({ children }) => (
                <ol className="mb-4 last:mb-0 pl-5 space-y-2 list-decimal">{children}</ol>
              ),
              li: ({ children }) => (
                <li className="flex items-start gap-2.5 leading-[1.75]">
                  <span className="mt-[10px] w-1.5 h-1.5 rounded-full bg-zinc-400 dark:bg-zinc-500 shrink-0" />
                  <span>{children}</span>
                </li>
              ),
              h1: ({ children }) => (
                <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50 mb-3 mt-6 first:mt-0 leading-snug">{children}</h1>
              ),
              h2: ({ children }) => (
                <h2 className="text-[17px] font-semibold text-zinc-900 dark:text-zinc-50 mb-2.5 mt-5 first:mt-0 leading-snug">{children}</h2>
              ),
              h3: ({ children }) => (
                <h3 className="text-[15px] font-semibold text-zinc-800 dark:text-zinc-100 mb-2 mt-4 first:mt-0">{children}</h3>
              ),
              strong: ({ children }) => (
                <strong className="font-semibold text-zinc-900 dark:text-zinc-50">{children}</strong>
              ),
              em: ({ children }) => (
                <em className="italic text-zinc-600 dark:text-zinc-300">{children}</em>
              ),
                  blockquote: ({ children }) => (
                    <blockquote className="border-l-[3px] border-zinc-200 dark:border-zinc-700 pl-4 my-4 text-zinc-500 dark:text-zinc-400 italic">
                      {children}
                    </blockquote>
                  ),
                  hr: () => <hr className="my-5 border-zinc-100 dark:border-zinc-800" />,
              a: ({ children, href }) => (
                
                <a href={href}
                  className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:opacity-80 transition-opacity"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {children}
                </a>
              ),
              code: ({ inline, className, children }) =>
                inline
                  ? <InlineCode>{children}</InlineCode>
                  : <CodeBlock className={className}>{children}</CodeBlock>,
              pre: ({ children }) => <>{children}</>,
              table: ({ children }) => (
                <div className="overflow-x-auto my-4 rounded-xl border border-zinc-200 dark:border-zinc-700">
                  <table className="w-full text-[13.5px]">{children}</table>
                </div>
              ),
              thead: ({ children }) => (
                <thead className="bg-zinc-50 dark:bg-zinc-800/60 border-b border-zinc-200 dark:border-zinc-700">
                  {children}
                </thead>
              ),
              th: ({ children }) => (
                <th className="px-4 py-2.5 text-left text-[11.5px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wide">
                  {children}
                </th>
              ),
              td: ({ children }) => (
                <td className="px-4 py-2.5 text-zinc-700 dark:text-zinc-300 border-t border-zinc-100 dark:border-zinc-800">
                  {children}
                </td>
              ),
            }}
          >
            {message.content || ''}
          </ReactMarkdown>

          {isStreaming && (
            <span className="inline-block w-[2px] h-[1.1em] bg-zinc-400 dark:bg-zinc-500 ml-0.5 align-middle animate-pulse rounded-full" />
          )}
        </div>

        <SourcesSection sources={message.sources} t={t} />

        {message.memoryContextUsed && (
          <div className="flex items-center gap-1.5 mt-3 text-[12px] text-zinc-400 dark:text-zinc-500">
            <Brain className="w-3.5 h-3.5" />
            {t('memoryContextUsed')}
          </div>
        )}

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
  )
}