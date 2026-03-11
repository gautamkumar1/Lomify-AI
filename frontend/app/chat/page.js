'use client'
// app/chat/page.js

import { useEffect, useRef, memo } from 'react'
import { useTranslation } from 'react-i18next'
import AppShell from '@/components/layout/AppShell'
import ChatMessage from '@/components/chat/ChatMessage'
import ChatInput from '@/components/chat/ChatInput'
import { useChat } from '@/lib/ChatContext'
import { LomexAILogo } from '@/Icons/Icons'
import { Loader2 } from 'lucide-react'
import { errorFromAPI } from '@/lib/toast'

function NewChatWelcome({ title, subtitle }) {
  return (
    <div className="flex flex-col items-center justify-center h-full px-4 md:px-8 pb-16 pt-8">
      <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-5 shadow-lg shadow-blue-200 dark:shadow-blue-900/30">
        <LomexAILogo className="shrink-0 w-12 h-12 rounded-2xl" />
      </div>
      <h1 className="text-xl font-semibold text-gray-900 dark:text-zinc-100 mb-1 text-center">{title}</h1>
      <p className="text-sm text-gray-500 dark:text-zinc-400 mb-8 text-center max-w-sm">{subtitle}</p>
    </div>
  )
}

const MemoizedChatMessage = memo(ChatMessage, (prev, next) => {
  if (prev.isStreaming || next.isStreaming) return false
  return (
    prev.message.content === next.message.content &&
    prev.message.id     === next.message.id
  )
})

export default function ChatPage() {
  const { activeSession, sendMessage, stopGeneration } = useChat()
  const { t } = useTranslation()
  const bottomRef = useRef(null)
  const messages = activeSession?.messages || []
  const isStreaming = activeSession?.isStreaming ?? false
  const isLoading   = activeSession?.isLoading   ?? false
  const error       = activeSession?.error       ?? null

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
          <span className="text-[13px]">Loading conversation…</span>
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell>
      <div className="flex flex-col h-full">
        <div className="flex-1 overflow-y-auto">
          {messages.length === 0 ? (
            <NewChatWelcome
              title={t('howCanIHelp')}
              subtitle={t('chatSubtitle')}
            />
          ) : (
            <div className="px-4 md:px-8 py-6 md:py-8 max-w-3xl w-full mx-auto">
              {activeSession?.title && (
                <p className="text-xs font-semibold text-gray-400 dark:text-zinc-500 uppercase tracking-widest mb-6">
                  {activeSession.title}
                </p>
              )}
              {messages.map((msg, idx) => {
                const isLast              = idx === messages.length - 1
                const isAwaitingFirstToken = isStreaming && isLast && msg.role === 'assistant' && msg.content === ''
                const showStreamingCursor  = isStreaming && isLast && msg.role === 'assistant' && msg.content !== ''

                return (
                  <MemoizedChatMessage
                    key={msg.id}
                    message={msg}
                    isStreaming={showStreamingCursor}
                    isAwaitingFirstToken={isAwaitingFirstToken}
                  />
                )
              })}
              <div ref={bottomRef} />
            </div>
          )}
        </div>
        <div className="mx-auto w-full mb-4 mx:2">
          <ChatInput
            onSend={sendMessage}
            onStop={stopGeneration}
            isStreaming={isStreaming}
          />
        </div>
      </div>
    </AppShell>
  )
}
