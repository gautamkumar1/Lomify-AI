'use client'
import { useState, useRef, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Paperclip, Send, X, FileText, Globe, Mic, Code2 } from 'lucide-react'

// ── Helpers ──────────────────────────────────────────────────────────────────

const URL_RE = /^(https?:\/\/)[\w\-._~:/?#[\]@!$&'()*+,;=%]+$/i

function detectType(text) {
  const trimmed = text.trim()
  if (URL_RE.test(trimmed)) return 'url'
  if (looksLikeCode(trimmed)) return 'code'
  return 'text'
}

function looksLikeCode(str) {
  const lines = str.split('\n')
  if (lines.length < 2) {
    return /^(const|let|var|function|import|export|class|def |<[a-zA-Z]|#include|SELECT |FROM |package )/.test(str)
  }
  let codeScore = 0
  for (const line of lines) {
    if (/^\s*(\/\/|#|\/\*|\*|<!--)/.test(line)) codeScore++
    if (/[{};=><()[\]]/.test(line)) codeScore++
    if (/^\s+(if|else|for|while|return|def |class |const |let |var )/.test(line)) codeScore++
  }
  return codeScore >= lines.length * 0.5
}

const LANG_HINTS = [
  [/^\s*<(!DOCTYPE|html|head|body)/i, 'HTML'],
  [/import .+ from ['"]|export (default|const|function)/, 'JS/TS'],
  [/def\s+\w+\(|import\s+\w+|print\(/, 'Python'],
  [/#include\s*<|int\s+main\(/, 'C/C++'],
  [/SELECT\s+.+FROM/i, 'SQL'],
  [/^\s*\{[\s\S]*"[\w]+"\s*:/, 'JSON'],
  [/^\s*[\w-]+\s*:\s*[\w#'"(]/, 'CSS'],
]

function detectLang(code) {
  for (const [re, lang] of LANG_HINTS) if (re.test(code)) return lang
  return 'Code'
}

function getDomain(url) {
  try { return new URL(url).hostname.replace('www.', '') } catch { return url }
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function ChatInput({ onSend, onAttach, isGenerating = false, onStop }) {
  const { t } = useTranslation()
  const [value, setValue] = useState('')
  const [attachments, setAttachments] = useState([])
  const [richBlocks, setRichBlocks] = useState([])
  const [isDragging, setIsDragging] = useState(false)

  const textareaRef = useRef(null)
  const fileInputRef = useRef(null)
  const containerRef = useRef(null)

  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, 200) + 'px'
  }, [value])

  useEffect(() => {
    return () => attachments.forEach((a) => URL.revokeObjectURL(a.url))
  }, [attachments])

  const addAttachment = (file) => {
    const url = URL.createObjectURL(file)
    setAttachments((prev) => [...prev, { file, url, id: Date.now() + Math.random() }])
    onAttach?.(file)
  }

  const removeAttachment = (id) => {
    setAttachments((prev) => {
      const found = prev.find((a) => a.id === id)
      if (found) URL.revokeObjectURL(found.url)
      return prev.filter((a) => a.id !== id)
    })
  }

  const addRichBlock = (content, type) => {
    setRichBlocks((prev) => [...prev, {
      id: Date.now() + Math.random(),
      type,
      content,
      lang: type === 'code' ? detectLang(content) : null,
    }])
  }

  const removeRichBlock = (id) => setRichBlocks((prev) => prev.filter((b) => b.id !== id))

  useEffect(() => {
    const handlePaste = (e) => {
      const items = Array.from(e.clipboardData?.items || [])
      const imageItem = items.find((i) => i.type.startsWith('image/'))
      if (imageItem) {
        const file = imageItem.getAsFile()
        if (file) { addAttachment(file); return }
      }

      const pasted = e.clipboardData?.getData('text') || ''
      if (!pasted.trim()) return

      const kind = detectType(pasted)
      if (kind === 'url' || kind === 'code') {
        e.preventDefault()
        addRichBlock(pasted.trim(), kind)
      }
    }
    window.addEventListener('paste', handlePaste)
    return () => window.removeEventListener('paste', handlePaste)
  }, [])

  const canSend = value.trim().length > 0 || attachments.length > 0 || richBlocks.length > 0

  const handleSend = () => {
    if (!canSend || isGenerating) return
    onSend?.(value.trim(), attachments, richBlocks)
    setValue('')
    attachments.forEach((a) => URL.revokeObjectURL(a.url))
    setAttachments([])
    setRichBlocks([])
    if (textareaRef.current) textareaRef.current.style.height = 'auto'
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleDragOver = (e) => { e.preventDefault(); setIsDragging(true) }
  const handleDragLeave = (e) => {
    if (!containerRef.current?.contains(e.relatedTarget)) setIsDragging(false)
  }
  const handleDrop = (e) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) addAttachment(file)
  }

  const isImage = (file) => file.type.startsWith('image/')
  const hasTopContent = attachments.length > 0 || richBlocks.length > 0

  return (
    <div
      ref={containerRef}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative w-full max-w-3xl mx-auto rounded-2xl border transition-all duration-150
        bg-white dark:bg-[#141A1F]
        ${isDragging
          ? 'border-[#7A9EAD] ring-2 ring-[#7A9EAD]/20'
          : 'border-[#E2E8EA] dark:border-[#3A4A52] hover:border-[#7A9EAD]/50 dark:hover:border-[#7A9EAD]/50'
        }
        focus-within:border-[#7A9EAD] dark:focus-within:border-[#7A9EAD]
        focus-within:ring-2 focus-within:ring-[#7A9EAD]/10 dark:focus-within:ring-[#7A9EAD]/10`}
    >
      {isDragging && (
        <div className="absolute inset-0 z-10 rounded-2xl bg-[#EEF3F5]/90 dark:bg-[#141A1F]/90 flex items-center justify-center pointer-events-none">
          <div className="flex items-center gap-2 text-[#527A8A] dark:text-[#7A9EAD] text-sm font-medium">
            <Paperclip className="w-4 h-4" />
            Drop to attach
          </div>
        </div>
      )}

      {hasTopContent && (
        <div className="flex flex-wrap gap-2 px-4 pt-3">

          {attachments.map(({ id, file, url }) => (
            <div key={id} className="relative group shrink-0">
              {isImage(file) ? (
                <>
                  <div className="w-14 h-14 rounded-xl overflow-hidden border border-[#E2E8EA] dark:border-[#3A4A52]">
                    <img src={url} alt={file.name} className="w-full h-full object-cover" />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeAttachment(id)}
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#17171C] dark:bg-[#F6F6F4] text-[#F6F6F4] dark:text-[#17171C] flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </>
              ) : (
                <div className="relative flex items-center gap-2 px-3 py-2 pr-7 rounded-xl border border-[#E2E8EA] dark:border-[#3A4A52] bg-[#EEF3F5] dark:bg-[#1E2A30] max-w-[180px]">
                  <FileText className="w-4 h-4 shrink-0 text-[#7A9EAD]" />
                  <div className="min-w-0">
                    <p className="text-[12px] font-medium text-[#17171C] dark:text-[#F6F6F4] truncate">{file.name}</p>
                    <p className="text-[10px] text-[#7A9EAD]">{(file.size / 1024).toFixed(1)} KB</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeAttachment(id)}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full flex items-center justify-center text-[#7A9EAD] hover:bg-[#E2E8EA] dark:hover:bg-[#3A4A52] transition-all"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </div>
              )}
            </div>
          ))}

          {richBlocks.map((block) => (
            <div key={block.id} className="relative group shrink-0">

              {block.type === 'url' && (
                <div className="relative flex items-center gap-2 px-3 py-2 pr-7 rounded-xl border border-[#C8DDE5] dark:border-[#2E4A5A] bg-[#EEF6FA] dark:bg-[#1A2C38] max-w-[220px]">
                  <div className="w-5 h-5 rounded-md overflow-hidden shrink-0 bg-white dark:bg-[#1E2A30] border border-[#E2E8EA] dark:border-[#3A4A52] flex items-center justify-center">
                    <img
                      src={`https://www.google.com/s2/favicons?domain=${getDomain(block.content)}&sz=32`}
                      alt=""
                      className="w-4 h-4 object-contain"
                      onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.nextSibling.style.display = 'flex' }}
                    />
                    <Globe className="w-3 h-3 text-[#7A9EAD] hidden" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-[#527A8A] dark:text-[#7AB8CC] uppercase tracking-wide leading-none mb-0.5">Link</p>
                    <p className="text-[12px] font-medium text-[#17171C] dark:text-[#F6F6F4] truncate">{getDomain(block.content)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeRichBlock(block.id)}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full flex items-center justify-center text-[#7A9EAD] hover:bg-[#D0E8F0] dark:hover:bg-[#2E4A5A] transition-all"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </div>
              )}

              {block.type === 'code' && (
                <div className="relative rounded-xl border border-[#D4D0E8] dark:border-[#3A3A52] bg-[#F5F4FA] dark:bg-[#1A1A2E] max-w-[260px] overflow-hidden">
                  <div className="flex items-center justify-between px-3 py-1.5 border-b border-[#D4D0E8] dark:border-[#3A3A52] bg-[#EEEDF6] dark:bg-[#22223A]">
                    <div className="flex items-center gap-1.5">
                      <Code2 className="w-3.5 h-3.5 text-[#7A70AD] dark:text-[#9B90CC]" />
                      <span className="text-[11px] font-semibold text-[#7A70AD] dark:text-[#9B90CC] uppercase tracking-wide">{block.lang}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeRichBlock(block.id)}
                      className="w-4 h-4 rounded-full flex items-center justify-center text-[#7A70AD] dark:text-[#9B90CC] hover:bg-[#D4D0E8] dark:hover:bg-[#3A3A52] transition-all"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </div>
                  <pre className="px-3 py-2 text-[11px] font-mono text-[#3A3060] dark:text-[#C8C4E8] leading-relaxed overflow-hidden" style={{ maxHeight: 60 }}>
                    <code>{block.content.split('\n').slice(0, 3).join('\n')}{block.content.split('\n').length > 3 ? '\n…' : ''}</code>
                  </pre>
                </div>
              )}

            </div>
          ))}
        </div>
      )}

      <div className="px-4 pt-3 pb-2">
        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={t('askAnything') || 'How can I help you today?'}
          className="w-full resize-none bg-transparent text-[15px] text-[#17171C] dark:text-[#F6F6F4] placeholder-[#7A9EAD]/60 dark:placeholder-[#3A4A52] outline-none leading-relaxed overflow-y-auto"
          style={{ minHeight: 24, maxHeight: 200 }}
        />
      </div>

      <div className="flex items-center justify-between px-3 pb-3 pt-1">
        <div className="flex items-center gap-1">
          <input
            ref={fileInputRef}
            type="file"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) addAttachment(file)
              e.target.value = ''
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Attach file"
            className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-[#527A8A] dark:text-[#7A9EAD] hover:bg-[#EEF3F5] dark:hover:bg-[#1E2A30] transition-all text-[13px] font-medium"
          >
            <Paperclip className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Voice input"
            className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-[#527A8A] dark:text-[#7A9EAD] hover:bg-[#EEF3F5] dark:hover:bg-[#1E2A30] transition-all text-[13px] font-medium"
          >
            <Mic className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          {isGenerating ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="Stop generating"
              className="w-8 h-8 rounded-full flex items-center justify-center bg-[#17171C] dark:bg-[#F6F6F4] text-[#F6F6F4] dark:text-[#17171C] hover:opacity-80 transition-all shadow-sm"
            >
              <div className="w-3 h-3 rounded-sm bg-current" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSend}
              disabled={!canSend}
              aria-label="Send message"
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                canSend
                  ? 'bg-[#17171C] dark:bg-[#F6F6F4] text-[#F6F6F4] dark:text-[#17171C] hover:opacity-80 shadow-sm'
                  : 'bg-[#EEF3F5] dark:bg-[#3A4A52] text-[#17171C] dark:text-[#17171C] cursor-not-allowed'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}