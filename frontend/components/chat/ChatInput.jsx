'use client'

import { useState, useRef, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import { Paperclip, ArrowUp, X, FileText, Globe, Mic, Code2, PencilLine, Save, Square, Loader2 } from 'lucide-react'

import prettier from "prettier/standalone"
import parserBabel from "prettier/plugins/babel.mjs"
import parserHtml from "prettier/plugins/html.mjs"
import parserPostcss from "prettier/plugins/postcss.mjs"

import { Prism as SyntaxHighlighter } from "react-syntax-highlighter"
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism"

const URL_RE = /^(https?:\/\/)[\w\-._~:/?#[\]@!$&'()*+,;=%]+$/i

const CODE_SIGNALS = [
  { re: /^\s*(import\s+[\w{},\s*]+\s+from\s+['"]|import\s*\()/m,          score: 15, label: 'esm-import'     },
  { re: /^\s*(export\s+(default\s+)?(function|class|const|let|var))/m,     score: 15, label: 'esm-export'     },
  { re: /^\s*(def |class )\w+.*:/m,                                         score: 15, label: 'python-def'     },
  { re: /^\s*(public|private|protected)\s+(static\s+)?\w+[\s(<]/m,         score: 14, label: 'java-modifier'  },
  { re: /^\s*#include\s*[<"]/m,                                             score: 15, label: 'c-include'      },
  { re: /^\s*<\?php/m,                                                      score: 15, label: 'php-open'       },
  { re: /^\s*(SELECT|INSERT|UPDATE|DELETE|CREATE|DROP|ALTER)\s+/im,         score: 12, label: 'sql'            },
  { re: /^\s*(const|let|var)\s+\w+\s*=/m,                                  score: 10, label: 'js-decl'        },
  { re: /^\s*(function\s+\w+|const\s+\w+\s*=\s*(async\s*)?\(.*\)\s*=>)/m, score: 10, label: 'js-fn'          },
  { re: /^\s*(if|for|while|switch)\s*\(.*\)\s*\{/m,                        score:  9, label: 'control-flow'   },
  { re: /\)\s*\{[\s\S]*\}/m,                                               score:  6, label: 'block-body'     },
  { re: /^\s*\w+\s*\(.*\)\s*;/m,                                           score:  5, label: 'fn-call'        },
  { re: /\/\/.+/,                                                            score:  4, label: 'line-comment'   },
  { re: /\/\*[\s\S]*?\*\//,                                                  score:  5, label: 'block-comment'  },
  { re: /#.+/,                                                               score:  3, label: 'hash-comment'   },
  { re: /[;{}()\[\]]\s*\n/,                                                  score:  6, label: 'syntax-chars'  },
  { re: /=>/,                                                                score:  5, label: 'arrow-fn'      },
  { re: /\?\./,                                                              score:  4, label: 'optional-chain' },
  { re: /\$\{.+\}/,                                                          score:  4, label: 'template-lit'  },
  { re: /<[A-Z]\w+[\s/>]/,                                                   score:  8, label: 'jsx-component' },
  { re: /<\/\w+>/,                                                            score:  6, label: 'closing-tag'   },
  { re: /className=["'`{]/,                                                   score:  8, label: 'jsx-classname' },
  { re: /\n {2,}\S/,                                                          score:  2, label: 'indentation'   },
]

const PROSE_SIGNALS = [
  { re: /[.!?]\s+[A-Z]/,      score: -4, label: 'sentences'    }, 
  { re: /\b(the|a|an)\b/i,    score: -2, label: 'articles'     }, 
  { re: /[,—–]\s/,            score: -2, label: 'prose-punct'  }, 
  { re: /\b(and|but|or)\b/i,  score: -2, label: 'conjunctions' },
  { re: /\b(I|you|we|they)\b/,score: -3, label: 'pronouns'     }, 
]

const CODE_THRESHOLD = 12

function detectType(text) {
  const trimmed = text.trim()
  if (URL_RE.test(trimmed)) return 'url'
  const isMultiLine = trimmed.includes('\n')
  if (!isMultiLine) return 'text'
  let score = 0
  for (const { re, score: s } of CODE_SIGNALS) {
    if (re.test(trimmed)) score += s
  }
  for (const { re, score: s } of PROSE_SIGNALS) {
    if (re.test(trimmed)) score += s   // s is negative
  }

  return score >= CODE_THRESHOLD ? 'code' : 'text'
}

function detectLang(code) {
  if (code.includes("import") || code.includes("const")) return "javascript"
  if (code.includes("<html")) return "html"
  if (code.includes("def ")) return "python"
  return "javascript"
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0')
  const s = (seconds % 60).toString().padStart(2, '0')
  return `${m}:${s}`
}

export default function ChatInput({
  onSend,
  isStreaming = false,
  onStop,
  isLoading = false,
  isRecording = false,
  isTranscribing = false,
  onStartRecording,
  onStopRecording,
  webSearchEnabled = false,
  onToggleWebSearch,
}) {
  const { t } = useTranslation()

  const [value, setValue] = useState('')
  const [attachments, setAttachments] = useState([])
  const [richBlocks, setRichBlocks] = useState([])
  const [editingId, setEditingId] = useState(null)
  const [editingValue, setEditingValue] = useState('')
  const [recordingSeconds, setRecordingSeconds] = useState(0)
  const timerRef = useRef(null)

  const textareaRef = useRef(null)
  const fileInputRef = useRef(null)

  useEffect(() => {
    if (isRecording) {
      setRecordingSeconds(0)
      timerRef.current = setInterval(() => {
        setRecordingSeconds((s) => s + 1)
      }, 1000)
    } else {
      clearInterval(timerRef.current)
      setRecordingSeconds(0)
    }
    return () => clearInterval(timerRef.current)
  }, [isRecording])

  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, 200) + 'px'
  }, [value])

  const formatCode = async (code) => {
    try {
      return await prettier.format(code, {
        parser: "babel",
        plugins: [parserBabel, parserHtml, parserPostcss],
        semi: true,
        singleQuote: true,
      })
    } catch {
      return code
    }
  }

  const addAttachment = (file) => {
    const url = URL.createObjectURL(file)
    setAttachments(prev => [...prev, { file, url, id: crypto.randomUUID() }])
  }

  const removeAttachment = (id) => setAttachments(prev => prev.filter(a => a.id !== id))

  const addRichBlock = (content, type) => {
    setRichBlocks(prev => [...prev, {
      id: crypto.randomUUID(),
      type,
      content,
      lang: detectLang(content),
    }])
  }

  const removeRichBlock = (id) => setRichBlocks(prev => prev.filter(b => b.id !== id))

  const saveEdit = async (id) => {
    let newContent = editingValue
    const block = richBlocks.find(b => b.id === id)
    if (block?.type === 'code') newContent = await formatCode(editingValue)
    setRichBlocks(prev => prev.map(b => b.id === id ? { ...b, content: newContent } : b))
    setEditingId(null)
  }

  useEffect(() => {
    const handlePaste = (e) => {
      const pasted = e.clipboardData?.getData('text') || ''
      if (!pasted.trim()) return
      const type = detectType(pasted)
      if (type === 'url' || type === 'code') {
        e.preventDefault()
        addRichBlock(pasted, type)
      }
    }
    window.addEventListener('paste', handlePaste)
    return () => window.removeEventListener('paste', handlePaste)
  }, [])

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleSend = () => {
    if (!value.trim() && !attachments.length && !richBlocks.length) return
    onSend?.(value, attachments, richBlocks)
    setValue('')
    setAttachments([])
    setRichBlocks([])
  }

  const hasContent = value.trim() || attachments.length > 0 || richBlocks.length > 0
  const hasPreviews = attachments.length > 0 || richBlocks.length > 0

  return (
    <div>
      {isRecording ? (
        <div className="w-full max-w-3xl mx-auto">
          <div className="relative rounded-3xl border border-orange-200 dark:border-orange-900/50 bg-white dark:bg-[#2f2f2f] shadow-lg px-5 py-4 flex items-center gap-4">

            {/* Pulsing red dot */}
            <div className="relative flex items-center justify-center shrink-0">
              <motion.div
                animate={{ scale: [1, 1.4, 1], opacity: [1, 0.4, 1] }}
                transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute w-5 h-5 rounded-full bg-red-400/30"
              />
              <div className="w-2.5 h-2.5 rounded-full bg-red-500 relative z-10" />
            </div>

            {/* Recording label */}
            <span className="text-[13px] font-medium text-zinc-500 dark:text-zinc-400">
              Recording
            </span>

            {/* Timer */}
            <span className="text-[15px] font-semibold text-orange-500 dark:text-orange-400 tabular-nums ml-auto">
              {formatTime(recordingSeconds)}
            </span>

            {/* Stop button */}
            <button
              type="button"
              onClick={() => onStopRecording?.(setValue)}
              title="Stop recording"
              className="
                flex items-center gap-2 px-4 py-2 rounded-2xl
                bg-orange-500 hover:bg-orange-600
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
          <div className="relative rounded-3xl border border-orange-200 dark:border-orange-900/50 bg-white dark:bg-[#2f2f2f] shadow-lg px-5 py-4 flex items-center gap-4">

            {/* Animated orange spinner */}
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              className="w-4 h-4 rounded-full border-2 border-orange-200 dark:border-orange-900 border-t-orange-500 shrink-0"
            />

            {/* Transcribing text with animated dots */}
            <div className="flex items-center gap-1">
              <span className="text-[14px] font-medium text-zinc-600 dark:text-zinc-300">
                Transcribing
              </span>
              {[0, 1, 2].map((i) => (
                <motion.span
                  key={i}
                  className="w-1 h-1 rounded-full bg-orange-500 inline-block"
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

            {/* Subtle hint text */}
            <span className="ml-auto text-[12px] text-zinc-400 dark:text-zinc-600">
              Processing audio...
            </span>

          </div>
        </div>
      ) : (
        <div className="w-full max-w-3xl mx-auto">
          <div className="relative rounded-3xl border border-gray-200 dark:border-[#383838] bg-white dark:bg-[#2f2f2f] shadow-lg overflow-hidden">

        {/* ── Attachments & Rich Blocks ── */}
        {hasPreviews && (
          <div className="flex flex-wrap gap-2 px-4 pt-3">

            {attachments.map(({ id, file, url }) => (
              <div key={id} className="relative group">
                {file.type.startsWith('image/') ? (
                  <>
                    <img src={url} className="w-14 h-14 object-cover rounded-xl border border-black/10 dark:border-white/10" />
                    <button
                      onClick={() => removeAttachment(id)}
                      className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-gray-800 dark:bg-[#1a1a1a] border border-black/20 dark:border-white/20 text-white/70 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X size={10} />
                    </button>
                  </>
                ) : (
                  <div className="flex items-center gap-2 bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 px-3 py-2 rounded-xl">
                    <FileText className="w-4 h-4 text-gray-400 dark:text-white/40 shrink-0" />
                    <span className="text-xs text-gray-600 dark:text-white/70 max-w-[120px] truncate">{file.name}</span>
                    <button
                      onClick={() => removeAttachment(id)}
                      className="ml-1 text-gray-400 dark:text-white/30 hover:text-gray-600 dark:hover:text-white/60 transition-colors"
                    >
                      <X size={11} />
                    </button>
                  </div>
                )}
              </div>
            ))}

            {richBlocks.map(block => (
              <div key={block.id} className="w-full">

                {/* URL block */}
                {block.type === 'url' && (
                  <div className="flex items-center gap-2.5 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 px-3 py-2.5 rounded-2xl">
                    <Globe className="w-4 h-4 text-blue-500 dark:text-blue-400 shrink-0" />
                    <div className="flex-1 min-w-0">
                      {editingId === block.id ? (
                        <input
                          value={editingValue}
                          onChange={e => setEditingValue(e.target.value)}
                          className="w-full bg-gray-100 dark:bg-white/10 border border-gray-300 dark:border-white/20 rounded-lg px-2 py-1 text-xs text-gray-800 dark:text-white outline-none"
                          autoFocus
                        />
                      ) : (
                        <a href={block.content} target="_blank" rel="noreferrer"
                          className="text-blue-500 dark:text-blue-400 text-xs break-all hover:underline line-clamp-1">
                          {block.content}
                        </a>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {editingId === block.id ? (
                        <button onClick={() => saveEdit(block.id)}
                          className="text-[11px] bg-gray-200 dark:bg-white/10 hover:bg-gray-300 dark:hover:bg-white/20 text-gray-800 dark:text-white px-2 py-1 rounded-lg transition-colors">
                          Save
                        </button>
                      ) : (
                        <button onClick={() => { setEditingId(block.id); setEditingValue(block.content) }}
                          className="text-[11px] text-gray-400 dark:text-white/40 hover:text-gray-700 dark:hover:text-white/70 px-2 py-1 rounded-lg hover:bg-gray-100 dark:hover:bg-white/5 transition-colors">
                          Edit
                        </button>
                      )}
                      <button onClick={() => removeRichBlock(block.id)}
                        className="text-gray-300 dark:text-white/30 hover:text-red-400 p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-white/5 transition-colors">
                        <X size={12} />
                      </button>
                    </div>
                  </div>
                )}

                {block.type === 'code' && (
                  <div className="border border-gray-200 dark:border-white/10 rounded-2xl overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-2 bg-gray-50 dark:bg-white/5 border-b border-gray-200 dark:border-white/10">
                      <div className="flex items-center gap-2">
                        <Code2 className="w-3.5 h-3.5 text-gray-400 dark:text-white/30" />
                      </div>
                      <div className="flex items-center gap-1">
                        {editingId === block.id ? (
                          <button onClick={() => saveEdit(block.id)}
                            className="text-[11px] bg-gray-200 dark:bg-white/10 hover:bg-gray-300 dark:hover:bg-white/20 text-gray-800 dark:text-white px-2 py-1 rounded-lg transition-colors">
                            <Save size={12} />
                          </button>
                        ) : (
                          <button onClick={() => { setEditingId(block.id); setEditingValue(block.content) }}
                            className="text-[11px] text-gray-400 dark:text-white/40 hover:text-gray-700 dark:hover:text-white/70 px-2 py-1 rounded-lg hover:bg-gray-100 dark:hover:bg-white/5 transition-colors">
                            <PencilLine  size={12}/>
                          </button>
                        )}
                        <button onClick={() => removeRichBlock(block.id)}
                          className="text-gray-300 dark:text-white/30 hover:text-red-400 p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-white/5 transition-colors">
                          <X size={12} />
                        </button>
                      </div>
                    </div>
                    <div className="max-h-40 overflow-y-auto">
                      {editingId === block.id ? (
                        <textarea
                          value={editingValue}
                          onChange={e => setEditingValue(e.target.value)}
                          className="w-full p-4 font-mono text-xs bg-gray-50 dark:bg-[#1a1a1a] text-gray-800 dark:text-white/80 outline-none resize-none min-h-[80px]"
                          autoFocus
                        />
                      ) : (
                        <SyntaxHighlighter
                          language={block.lang}
                          style={oneDark}
                          customStyle={{ margin: 0, padding: '12px 16px', background: '#1a1a1a', fontSize: '12px' }}
                        >
                          {block.content}
                        </SyntaxHighlighter>
                      )}
                    </div>
                  </div>
                )}

              </div>
            ))}
          </div>
        )}

        {/* ── Textarea ── */}
        <div className={`px-4 ${hasPreviews ? 'pt-2 pb-3' : 'pt-3.5 pb-2'}`}>
          <textarea
            ref={textareaRef}
            rows={1}
            value={value}
            onChange={e => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t('askAnything') || 'How can I help you today?'}
            className="w-full resize-none bg-transparent outline-none text-[15px] text-gray-900 dark:text-white/90 placeholder-gray-400 dark:placeholder-white/30 leading-relaxed"
            style={{ maxHeight: '200px', overflowY: 'auto' }}
          />
        </div>

        {/* ── Toolbar ── */}
        <div className="flex items-center justify-between px-3 pb-3">
        <div className="flex items-center gap-0.5">
          <input
            ref={fileInputRef}
            type="file"
            hidden
            onChange={e => {
              const file = e.target.files?.[0]
              if (file) addAttachment(file)
              e.target.value = ''
            }}
          />

          {/* Paperclip button commented out */}
          {/*
          <button
            onClick={() => fileInputRef.current?.click()}
            title="Attach file"
            className="w-9 h-9 flex items-center justify-center rounded-xl text-gray-400 dark:text-white/40 hover:text-gray-700 dark:hover:text-white/80 hover:bg-gray-100 dark:hover:bg-white/5 transition-all"
          >
            <Paperclip size={18} />
          </button>
          */}

          {/* Voice recorder button */}
          <button
            type="button"
            onClick={() => onStartRecording?.()}
            title="Record voice"
            className="w-9 h-9 flex items-center justify-center rounded-xl text-gray-400 dark:text-white/40 hover:text-gray-700 dark:hover:text-white/80 hover:bg-gray-100 dark:hover:bg-white/5 transition-all"
          >
            <Mic size={18} />
          </button>

          <button
            type="button"
            onClick={() => onToggleWebSearch?.()}
            title={webSearchEnabled ? 'Turn off web search' : 'Search the web'}
            className={`w-9 h-9 flex items-center justify-center rounded-xl transition-all ${
              webSearchEnabled
                ? 'text-orange-500 bg-orange-50 dark:bg-orange-500/10 hover:bg-orange-100 dark:hover:bg-orange-500/20'
                : 'text-gray-400 dark:text-white/40 hover:text-gray-700 dark:hover:text-white/80 hover:bg-gray-100 dark:hover:bg-white/5'
            }`}
          >
            <Globe size={18} />
          </button>
        </div>

          <button
            type="button"
            onClick={isStreaming ? onStop : handleSend}
            disabled={isStreaming || isLoading ? true : !hasContent}
            title={isStreaming ? (t('stopGeneration') || 'Stop generating') : (t('send') || 'Send')}
            aria-label={isStreaming ? (t('stopGeneration') || 'Stop generating') : (t('send') || 'Send')}
            className={`w-8 h-8 flex items-center justify-center rounded-full transition-all duration-150 ${
              isStreaming
                ? 'bg-red-500 dark:bg-red-600 text-white hover:bg-red-600 dark:hover:bg-red-700'
                : hasContent
                ? 'bg-orange-500 dark:bg-white text-zinc-900 dark:text-[#1a1a1a] hover:bg-gray-700 dark:hover:bg-white/90'
                : 'bg-gray-100 dark:bg-white/10 text-gray-300 dark:text-white/20 cursor-not-allowed'
            }`}
          >
            {isStreaming ? <Square size={16} fill="currentColor" /> : isLoading ? <Loader2 size={16} className="animate-spin" /> : <ArrowUp size={16} strokeWidth={2.5} />}
          </button>
        </div>

          </div>
        </div>
      )}
    </div>
  )
}