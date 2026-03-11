'use client'

import { useState, useRef, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Paperclip, ArrowUp, X, FileText, Globe, Mic, Code2, PencilLine, Save } from 'lucide-react'

import prettier from "prettier/standalone"
import parserBabel from "prettier/plugins/babel.mjs"
import parserHtml from "prettier/plugins/html.mjs"
import parserPostcss from "prettier/plugins/postcss.mjs"

import { Prism as SyntaxHighlighter } from "react-syntax-highlighter"
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism"

const URL_RE = /^(https?:\/\/)[\w\-._~:/?#[\]@!$&'()*+,;=%]+$/i

function detectType(text) {
  const trimmed = text.trim()
  if (URL_RE.test(trimmed)) return 'url'
  if (trimmed.includes('\n')) return 'code'
  return 'text'
}

function detectLang(code) {
  if (code.includes("import") || code.includes("const")) return "javascript"
  if (code.includes("<html")) return "html"
  if (code.includes("def ")) return "python"
  return "javascript"
}

export default function ChatInput({ onSend }) {
  const { t } = useTranslation()

  const [value, setValue] = useState('')
  const [attachments, setAttachments] = useState([])
  const [richBlocks, setRichBlocks] = useState([])
  const [editingId, setEditingId] = useState(null)
  const [editingValue, setEditingValue] = useState('')

  const textareaRef = useRef(null)
  const fileInputRef = useRef(null)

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

                {/* Code block */}
                {block.type === 'code' && (
                  <div className="border border-gray-200 dark:border-white/10 rounded-2xl overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-2 bg-gray-50 dark:bg-white/5 border-b border-gray-200 dark:border-white/10">
                      <div className="flex items-center gap-2">
                        <Code2 className="w-3.5 h-3.5 text-gray-400 dark:text-white/30" />
                        <span className="text-[11px] text-gray-400 dark:text-white/40 font-mono">{block.lang}</span>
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

          {/* Mic button commented out */}
          {/*
          <button
            title="Voice input"
            className="w-9 h-9 flex items-center justify-center rounded-xl text-gray-400 dark:text-white/40 hover:text-gray-700 dark:hover:text-white/80 hover:bg-gray-100 dark:hover:bg-white/5 transition-all"
          >
            <Mic size={18} />
          </button>
          */}
        </div>

          <button
            onClick={handleSend}
            disabled={!hasContent}
            className={`w-8 h-8 flex items-center justify-center rounded-full transition-all duration-150 ${
              hasContent
                ? 'bg-gray-900 dark:bg-white text-white dark:text-[#1a1a1a] hover:bg-gray-700 dark:hover:bg-white/90'
                : 'bg-gray-100 dark:bg-white/10 text-gray-300 dark:text-white/20 cursor-not-allowed'
            }`}
          >
            <ArrowUp size={16} strokeWidth={2.5} />
          </button>
        </div>

      </div>
    </div>
  )
}