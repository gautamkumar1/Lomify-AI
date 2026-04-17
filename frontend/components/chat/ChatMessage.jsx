'use client'
// components/chat/ChatMessage.jsx

import { useState, useCallback, useRef, useEffect } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism'
import { useTranslation } from 'react-i18next'
import {
  Brain, CopyCheck, Copy,
  ChevronDown, FileText, Sparkles,
  Clipboard, Check,
} from 'lucide-react'
import { useChatNotifications } from '@/lib/chatNotification'
import toast from 'react-hot-toast'

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────

/** Copy text; Clipboard API often fails on plain HTTP (non-localhost). Uses execCommand fallback. */
async function copyTextToClipboard(text) {
  if (typeof window === 'undefined') return false
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* fall through — e.g. NotAllowedError on insecure origins */
  }
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0'
    document.body.appendChild(ta)
    ta.focus()
    ta.select()
    ta.setSelectionRange(0, text.length)
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch {
    return false
  }
}

function formatTime(ts) {
  if (!ts) return ''
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

// ─────────────────────────────────────────────
// Code block with language label + copy button
// ─────────────────────────────────────────────
function CodeBlock({ children, className }) {
  const { t } = useTranslation()
  const [copied, setCopied] = useState(false)
  const lang    = /language-(\w+)/.exec(className || '')?.[1] ?? 'text'
  const code    = String(children).replace(/\n$/, '')

  const handleCopy = useCallback(async () => {
    const ok = await copyTextToClipboard(code)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } else {
      toast.error(t('copyFailed'))
    }
  }, [code, t])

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
// Inline citation badge  [filename, Page N] or [filename]
// ─────────────────────────────────────────────

/** Matches citation brackets like [doc.pdf, Page 1] or [doc.docx] (bare filename) */
const CITATION_SPLIT_RE = /(\[[^\[\]\n]+\.(?:pdf|docx?|txt|xlsx?|pptx?|csv|md)(?:,\s*Pages?[^\[\]\n]*)?\])/gi
const CITATION_TEST_RE  = /^\[[^\[\]\n]+\.(?:pdf|docx?|txt|xlsx?|pptx?|csv|md)(?:,\s*Pages?[^\[\]\n]*)?\]$/i

function CitationBadge({ label }) {
  // label = inner text without brackets, e.g. "doc.pdf, Page 1"
  const comma = label.indexOf(',')
  const filename = comma !== -1 ? label.slice(0, comma).trim() : label
  const location = comma !== -1 ? label.slice(comma + 1).trim() : ''
  return (
    <span
      title={label}
      className="inline-flex items-center gap-1 mx-0.5 px-2 py-[3px] text-[11px] font-medium rounded-full
        bg-amber-50 dark:bg-amber-950/40
        text-amber-700 dark:text-amber-300
        border border-amber-200 dark:border-amber-800
        align-middle whitespace-nowrap not-italic"
    >
      <FileText className="w-3 h-3 shrink-0 text-amber-500 dark:text-amber-400" />
      <span className="max-w-[110px] truncate">{filename}</span>
      {location && <span className="opacity-60 font-normal">{location}</span>}
    </span>
  )
}

/**
 * Split a plain string by citation patterns and return an array of strings + CitationBadge elements.
 * Returns the original string unchanged when no citations are found.
 */
function splitWithCitations(text) {
  const parts = text.split(CITATION_SPLIT_RE)
  if (parts.length <= 1) return [text]
  return parts
    .map((part, i) => {
      if (CITATION_TEST_RE.test(part)) {
        return <CitationBadge key={`cite-${i}`} label={part.slice(1, -1)} />
      }
      return part || null
    })
    .filter(Boolean)
}

/**
 * Recursively walk React children and replace citation bracket strings with CitationBadge elements.
 * Safe to call on any children value (string, array, element, null).
 */
function wrapWithCitations(children) {
  if (children == null) return children
  if (typeof children === 'string') return splitWithCitations(children)
  if (Array.isArray(children)) {
    return children.flatMap((child, idx) => {
      if (typeof child === 'string') {
        const parts = splitWithCitations(child)
        // Re-key CitationBadge elements to avoid duplicates when inside an array
        return parts.map((p, j) =>
          p && typeof p === 'object' ? { ...p, key: `arr-${idx}-${j}` } : p
        )
      }
      return [child]
    })
  }
  return children
}

// ─────────────────────────────────────────────
// Sources panel  (shown after response streams)
// ─────────────────────────────────────────────
function SourcesSection({ sources, t }) {
  const [open, setOpen] = useState(true)
  if (!sources?.length) return null

  const count = sources.length

  return (
    <div className="mt-3 pt-3 border-t border-zinc-100 dark:border-zinc-800/60">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-2 text-[12px] font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors group"
      >
        <span className="flex items-center justify-center w-[18px] h-[18px] rounded-full bg-amber-100 dark:bg-amber-900/50 shrink-0">
          <FileText className="w-[10px] h-[10px] text-amber-600 dark:text-amber-400" />
        </span>
        <span>
          {t('groundedIn')} <span className="text-amber-600 dark:text-amber-400 font-semibold">{count}</span>{' '}
          {count === 1 ? t('source') : t('sources')}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-zinc-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="flex flex-wrap gap-2 mt-2.5 pl-0.5">
          {sources.map((src) => (
            <span
              key={src}
              title={src}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11.5px] font-medium
                bg-gradient-to-r from-amber-50 to-orange-50
                dark:from-amber-950/30 dark:to-orange-950/30
                text-amber-800 dark:text-amber-300
                border border-amber-200/80 dark:border-amber-800/50
                shadow-sm max-w-[240px]"
            >
              <FileText className="w-3 h-3 shrink-0 text-amber-500 dark:text-amber-400" />
              <span className="truncate">{src}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────
// Copy message text (assistant reply or user question; always visible)
// ─────────────────────────────────────────────
function MessageCopyButton({ text, t, className = '' }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = useCallback(async () => {
    const s = text ?? ''
    if (!s.trim()) return
    const ok = await copyTextToClipboard(s)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } else {
      toast.error(t('copyFailed'))
    }
  }, [text, t])

  const empty = !(text ?? '').trim()

  return (
    <div className={`flex items-center ${className}`}>
      <button
        type="button"
        onClick={handleCopy}
        disabled={empty}
        title={t('copy')}
        aria-label={t('copy')}
        className="
          flex items-center gap-1.5 px-2 py-1 rounded-lg shrink-0
          text-[11.5px] text-zinc-400 dark:text-zinc-500
          hover:text-zinc-700 dark:hover:text-zinc-200
          hover:bg-zinc-100 dark:hover:bg-zinc-700
          transition-colors
          focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-300 dark:focus-visible:ring-zinc-600
          disabled:opacity-30 disabled:pointer-events-none disabled:hover:bg-transparent
        "
      >
        {copied ? (
          <Check className="w-3.5 h-3.5 text-emerald-500" strokeWidth={2.25} aria-hidden />
        ) : (
          <Clipboard className="w-3.5 h-3.5" strokeWidth={1.8} aria-hidden />
        )}
        <span>{copied ? 'Copied' : t('copy')}</span>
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
  const { t } = useTranslation()
  const { notify } = useChatNotifications()
  const prevStreaming = useRef(isStreaming)

  useEffect(() => {
    // Fires when streaming transitions from true → false (response just finished)
    if (prevStreaming.current === true && isStreaming === false && message.role === 'assistant') {
      notify(message.content)
    }
    prevStreaming.current = isStreaming
  }, [isStreaming, message.content, message.role, notify])

  // ── Thinking state ──────────────────────────
  if (isAwaitingFirstToken) return <ThinkingBubble />

  // ── User bubble ─────────────────────────────
  if (message.role === 'user') {
    return (
      <div className="flex justify-end px-2 md:px-0 w-full min-w-0">
        <div className="flex flex-col items-end gap-1 w-full max-w-[min(92%,42rem)] sm:max-w-[min(90%,44rem)]">
          <div
            className="
              bg-[#d37a24] text-white
              font-medium rounded-tl-xl rounded-bl-xl rounded-br-xl rounded-tr-none
              px-4 py-2.5 leading-relaxed shadow-sm whitespace-pre-wrap
            "
            style={{ fontSize, fontFamily }}
          >
            {message.content}
          </div>
          <MessageCopyButton
            text={message.content}
            t={t}
            className="w-full justify-end"
          />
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
                <p className="mb-4 last:mb-0 leading-[1.75]">{wrapWithCitations(children)}</p>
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
                  <span>{wrapWithCitations(children)}</span>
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

        <MessageCopyButton text={message.content} t={t} />

        {message.timestamp && (
          <span className="block text-[10.5px] text-zinc-400 dark:text-zinc-500 mt-1 px-1 opacity-0 group-hover:opacity-100 transition-opacity">
            {formatTime(message.timestamp)}
          </span>
        )}
    </div>
  )
}