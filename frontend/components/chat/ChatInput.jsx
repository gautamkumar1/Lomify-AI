'use client'
import { useState, useRef, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Mic, MicOff, Paperclip, Send } from 'lucide-react'

export default function ChatInput({ onSend, onAttach }) {
  const { t } = useTranslation()
  const [value, setValue] = useState('')
  const [isRecording, setIsRecording] = useState(false)

  const textareaRef = useRef(null)
  const fileInputRef = useRef(null)

  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, 128) + 'px'
  }, [value])

  const canSend = value.trim().length > 0

  const handleSend = () => {
    if (!canSend) return
    onSend?.(value.trim())
    setValue('')
    if (textareaRef.current) textareaRef.current.style.height = 'auto'
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleAttachClick = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    onAttach?.(file)
    e.target.value = ''
  }

  const toggleMic = () => {
    setIsRecording((prev) => !prev)
  }

  return (
    <div className="border-t border-gray-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 md:px-6 py-3 md:py-4">
      <div
        className={`flex items-end gap-2 md:gap-3 rounded-xl border px-3 md:px-4 py-2.5 md:py-3 transition-all
          ${canSend ? 'border-blue-300 dark:border-blue-600 ring-2 ring-blue-50 dark:ring-blue-900/30' : 'border-gray-200 dark:border-zinc-700'}
          focus-within:border-blue-400 dark:focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100 dark:focus-within:ring-blue-900/40
          bg-gray-50 dark:bg-zinc-800`}
      >
        {/* Attachment */}
        <button
          type="button"
          onClick={handleAttachClick}
          aria-label="Attach file"
          className="text-gray-400 dark:text-zinc-500 hover:text-gray-600 dark:hover:text-zinc-300 transition-colors pb-0.5"
        >
          <Paperclip className="w-5 h-5" />
        </button>

        <input
          ref={fileInputRef}
          type="file"
          hidden
          onChange={handleFileChange}
        />

        {/* Input */}
        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={t('askAnything')}
          className="flex-1 resize-none bg-transparent text-sm text-gray-800 dark:text-zinc-100 placeholder-gray-400 dark:placeholder-zinc-500 outline-none leading-relaxed overflow-y-auto"
          style={{ minHeight: 22, maxHeight: 128 }}
        />

        {/* <button
          type="button"
          onClick={toggleMic}
          aria-label={isRecording ? 'Stop voice input' : 'Start voice input'}
          className={`transition-colors pb-0.5 ${
            isRecording ? 'text-red-500 hover:text-red-600' : 'text-gray-400 dark:text-zinc-500 hover:text-gray-600 dark:hover:text-zinc-300'
          }`}
        >
          {isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button> */}

        {/* Send */}
        <button
          type="button"
          onClick={handleSend}
          disabled={!canSend}
          aria-label="Send message"
          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
            canSend
              ? 'bg-blue-600 dark:bg-blue-500 text-white hover:bg-blue-700 dark:hover:bg-blue-600 shadow-sm'
              : 'bg-gray-200 dark:bg-zinc-700 text-gray-400 dark:text-zinc-500 cursor-not-allowed'
          }`}
        >
          <Send className="w-4 h-4" />
        </button>
      </div>

      <p className="text-center text-xs text-gray-400 dark:text-zinc-500 mt-2">
        {t('dataNotUsed')}
      </p>
    </div>
  )
}