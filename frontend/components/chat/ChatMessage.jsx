'use client'
// components/chat/ChatMessage.jsx

import { useState } from 'react'
import { useI18n } from '@/lib/i18n'
import { Brain, CopyCheck, Files, Undo2 } from 'lucide-react'

function renderContent(text) {
  return text.split('\n\n').map((block, i) => {
    const html = block.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    return <p key={i} className="mb-2.5 last:mb-0 leading-relaxed" dangerouslySetInnerHTML={{ __html: html }} />
  })
}

export default function ChatMessage({ message }) {
  const { t } = useI18n()
  const [sourcesOpen, setSourcesOpen] = useState(false)
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    })
  }

  if (message.role === 'user') {
    return (
      <div className="flex justify-end mb-4 px-2 md:px-0">
        <div className="max-w-[85%] md:max-w-[60%] bg-white border border-gray-200 rounded-2xl rounded-tr-sm px-4 py-3 text-sm text-gray-800 shadow-sm">
          {message.content}
        </div>
      </div>
    )
  }

  return (
    <div className="flex justify-start mb-4 px-2 md:px-0">
      <div className="max-w-[92%] md:max-w-[78%] bg-white border border-gray-200 rounded-2xl rounded-tl-sm px-4 md:px-5 py-4 shadow-sm">
        <div className="text-sm text-gray-800">
          {renderContent(message.content)}
        </div>

        {(message.sources?.length > 0 || message.memoryContextUsed) && (
          <div className="mt-3 pt-3 border-t border-gray-100 space-y-2">
            {message.sources?.length > 0 && (
              <div>
                <button
                  type="button"
                  onClick={() => setSourcesOpen((o) => !o)}
                  className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-700 transition-colors"
                >
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path d="M1.5 2h9M1.5 5h7M1.5 8h5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                  </svg>
                  {t.groundedIn} {message.sources.length} {t.sources}
                  <svg width="11" height="11" viewBox="0 0 11 11" fill="none" className={`transition-transform ${sourcesOpen ? 'rotate-180' : ''}`}>
                    <path d="M2 4l3.5 3L9 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                  </svg>
                </button>
                {sourcesOpen && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {message.sources.map((src) => (
                      <span key={src} className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full font-mono truncate max-w-[160px]">
                        {src}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
            {message.memoryContextUsed && (
              <div className="flex items-center gap-1.5 text-xs text-gray-400">
                <Brain />
                {t.memoryContextUsed}
              </div>
            )}
          </div>
        )}

        <div className="flex items-center gap-2 mt-3">
          <button
            type="button"
            onClick={handleCopy}
            title={t.copy}
            className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-600 transition-colors"
          >
            {copied ? (
              <CopyCheck />
            ) : (
              <Files />
            )}
          </button>
          <button
            type="button"
            title={t.regenerate}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <Undo2 />
          </button>
        </div>
      </div>
    </div>
  )
}
