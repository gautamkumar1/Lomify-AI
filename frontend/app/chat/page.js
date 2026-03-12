'use client'
// app/chat/page.js

import { useEffect, useRef, memo } from 'react'
import { useTranslation } from 'react-i18next'
import AppShell from '@/components/layout/AppShell'
import ChatMessage from '@/components/chat/ChatMessage'
import ChatInput from '@/components/chat/ChatInput'
import { useChat } from '@/lib/ChatContext'
import { LomexAILogo } from '@/Icons/Icons'
import { Brain, FileText, Loader2, MessageCircle, PencilLine } from 'lucide-react'
import { errorFromAPI } from '@/lib/toast'

const SUGGESTIONS = [
  { emoji: <PencilLine size={16}/>, label: 'Help me write' },
  { emoji: <Brain size={16}/>, label: 'Brainstorm ideas' },
  { emoji: <FileText size={16}/>, label: 'Summarize a document' },
  { emoji: <MessageCircle size={16}/>, label: 'Explain a concept' },
]

const MemoizedChatMessage = memo(ChatMessage, (prev, next) => {
  if (prev.isStreaming || next.isStreaming) return false
  return (
    prev.message.content === next.message.content &&
    prev.message.id === next.message.id
  )
})

function ThinkingDots() {
  return (
    <div className="flex items-center gap-1 py-2 px-1">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="w-1.5 h-1.5 rounded-full bg-zinc-400 dark:bg-zinc-500 animate-bounce"
          style={{ animationDelay: `${i * 120}ms`, animationDuration: '900ms' }}
        />
      ))}
    </div>
  )
}

export default function ChatPage() {
  const { activeSession, sendMessage, stopGeneration } = useChat()
  const { t } = useTranslation()
  const bottomRef = useRef(null)
  const messages = activeSession?.messages || []
  const isStreaming = activeSession?.isStreaming ?? false
  const isLoading = activeSession?.isLoading ?? false
  const error = activeSession?.error ?? null
  const isEmpty = messages.length === 0

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  const lastContent = messages[messages.length - 1]?.content ?? ''
  useEffect(() => {
    if (!isStreaming) return
    bottomRef.current?.scrollIntoView({ behavior: 'instant' })
  }, [isStreaming, lastContent])

  useEffect(() => {
    if (error && messages.length === 0) {
      errorFromAPI({ message: error }, 'FAILED_TO_LOAD_CONVERSATION')
    }
  }, [error, messages.length])

  if (isLoading && messages.length === 0) {
    return (
      <AppShell>
        <div className="flex flex-col h-full items-center justify-center gap-3 text-zinc-400 dark:text-zinc-500">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span className="text-[13px] font-medium">Loading conversation…</span>
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell>
      <div className="flex flex-col h-full bg-white dark:bg-[#1E1E24]">

        {isEmpty ? (
          /* ─────────────────────────────────────────────────────
             EMPTY STATE
             Logo + greeting sit above the input,
             input is dead-center in the viewport,
             suggestion chips sit below it — exactly like Claude
          ───────────────────────────────────────────────────── */
          <div className="flex flex-col flex-1 items-center justify-center px-4">
            <div className="w-full max-w-[660px] flex flex-col items-center">

              {/* Logo */}
              <div className="mb-3">
                <LomexAILogo className="w-10 h-10 rounded-2xl" />
              </div>

              {/* Greeting */}
              <h1 className="text-[22px] font-semibold text-zinc-800 dark:text-zinc-100 mb-6 tracking-tight text-center">
                {t('howCanIHelp')}
              </h1>

              {/* Chat input — centered */}
              <div className="w-full mb-4">
                <ChatInput
                  onSend={sendMessage}
                  onStop={stopGeneration}
                  isStreaming={isStreaming}
                />
              </div>

              {/* Suggestion chips */}
              <div className="flex flex-wrap gap-2 justify-center">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s.label}
                    onClick={() => sendMessage(s.label)}
                    className="
                      flex items-center gap-1.5 px-3.5 py-1.5 rounded-full
                      bg-zinc-50 dark:bg-zinc-800/80
                      border border-zinc-200 dark:border-zinc-700/60
                      text-[12.5px] font-medium text-zinc-500 dark:text-zinc-400
                      hover:bg-zinc-100 dark:hover:bg-zinc-700/80
                      hover:text-zinc-800 dark:hover:text-zinc-200
                      hover:border-zinc-300 dark:hover:border-zinc-600
                      transition-all duration-150 select-none
                    "
                  >
                    <span className="text-[13px]">{s.emoji}</span>
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

        ) : (
          /* ─────────────────────────────────────────────────────
             ACTIVE CHAT
             Messages scroll freely, input pinned at bottom
          ───────────────────────────────────────────────────── */
          <>
            <div className="flex-1 overflow-y-auto">
              <div className="max-w-[660px] w-full mx-auto px-4 md:px-6 py-8 space-y-6">

                {activeSession?.title && (
                  <p className="text-[11px] font-semibold text-zinc-400 dark:text-zinc-600 uppercase tracking-widest mb-2">
                    {activeSession.title}
                  </p>
                )}

                {messages.map((msg, idx) => {
                  const isLast = idx === messages.length - 1
                  const isAwaitingFirstToken =
                    isStreaming && isLast && msg.role === 'assistant' && msg.content === ''
                  const showStreamingCursor =
                    isStreaming && isLast && msg.role === 'assistant' && msg.content !== ''

                  return (
                    <div
                      key={msg.id}
                      className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      {msg.role === 'user' ? (
                        /* User — right-aligned pill */
                        <div className="
                          max-w-[80%] px-4 py-2.5 rounded-[18px]
                          bg-zinc-100 dark:bg-zinc-800
                          text-[14.5px] text-zinc-800 dark:text-zinc-100
                          leading-relaxed whitespace-pre-wrap
                        ">
                          {msg.content}
                        </div>
                      ) : (
                        /* Assistant — left-aligned full-width prose, no bubble */
                        <div className="w-full text-[14.5px] leading-[1.75] text-zinc-800 dark:text-zinc-100">
                          {isAwaitingFirstToken ? (
                            <ThinkingDots />
                          ) : (
                            <MemoizedChatMessage
                              message={msg}
                              isStreaming={showStreamingCursor}
                              isAwaitingFirstToken={false}
                            />
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}

                <div ref={bottomRef} />
              </div>
            </div>

            {/* Input pinned to bottom with soft fade */}
            <div className="shrink-0 w-full px-4 pb-5 pt-3 bg-gradient-to-t from-white dark:from-[#1E1E24] to-transparent">
              <div className="max-w-[660px] mx-auto">
                <ChatInput
                  onSend={sendMessage}
                  onStop={stopGeneration}
                  isStreaming={isStreaming}
                />
              </div>
            </div>
          </>
        )}

      </div>
    </AppShell>
  )
}