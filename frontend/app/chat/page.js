'use client'
// app/chat/page.js

import { useEffect, useRef } from 'react'
import AppShell from '@/components/layout/AppShell'
import ChatMessage from '@/components/chat/ChatMessage'
import ChatInput from '@/components/chat/ChatInput'
import { useChat } from '@/lib/ChatContext'
import { useI18n } from '@/lib/i18n'

function NewChatWelcome({ onSuggestion, suggestions, title, subtitle }) {
  return (
    <div className="flex flex-col items-center justify-center h-full px-4 md:px-8 pb-16 pt-8">
      <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-5 shadow-lg shadow-blue-200">
                <svg
            xmlns="http://www.w3.org/2000/svg"
            // width="24" height="24"
            viewBox="0 0 24 24"
            fill="none"
            className="flex-shrink-0 w-12 h-12 rounded-2xl"
          >
            <rect width="24" height="24" rx="5" fill="#09090B" />
            <path
              d="M6 7V17H15"
              stroke="white"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
      </div>
      <h1 className="text-xl font-semibold text-gray-900 mb-1 text-center">{title}</h1>
      <p className="text-sm text-gray-500 mb-8 text-center max-w-sm">{subtitle}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full max-w-xl">
        {suggestions.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => onSuggestion(s)}
            className="text-left px-4 py-3 rounded-xl border border-gray-200 bg-white text-sm text-gray-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 transition-all shadow-sm active:scale-95"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  )
}

export default function ChatPage() {
  const { activeSession, sendMessage } = useChat()
  const { t } = useI18n()
  const bottomRef = useRef(null)
  const messages = activeSession?.messages || []

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  return (
    <AppShell>
      <div className="flex flex-col h-full">
        <div className="flex-1 overflow-y-auto">
          {messages.length === 0 ? (
            <NewChatWelcome
              onSuggestion={sendMessage}
              suggestions={t.suggestions}
              title={t.howCanIHelp}
              subtitle={t.chatSubtitle}
            />
          ) : (
            <div className="px-4 md:px-8 py-6 md:py-8 max-w-3xl w-full mx-auto">
              {activeSession?.title && (
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-6">
                  {activeSession.title}
                </p>
              )}
              {messages.map((msg) => (
                <ChatMessage key={msg.id} message={msg} />
              ))}
              <div ref={bottomRef} />
            </div>
          )}
        </div>
        <div className="w-full mx-auto w-full">
          <ChatInput onSend={sendMessage} />
        </div>
      </div>
    </AppShell>
  )
}
