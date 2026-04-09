'use client'

import { useEffect, useRef, memo } from 'react'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'
import AppShell from '@/components/layout/AppShell'
import ChatMessage from '@/components/chat/ChatMessage'
import ChatInput from '@/components/chat/ChatInput'
import { useChat } from '@/lib/ChatContext'
import { LomexAILogo } from '@/Icons/Icons'
import { Brain, FileText, MessageCircle, PencilLine } from 'lucide-react'
import { errorFromAPI } from '@/lib/toast'
import { LumaSpin } from '@/components/ui/luma-spin'

const SUGGESTIONS = [
  { icon: <PencilLine size={14} />, label: 'Help me write' },
  { icon: <Brain size={14} />, label: 'Brainstorm ideas' },
  { icon: <FileText size={14} />, label: 'Summarize a document' },
  { icon: <MessageCircle size={14} />, label: 'Explain a concept' },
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
    <div className="flex items-center gap-1.5 py-2 px-1">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="w-1.5 h-1.5 rounded-full bg-zinc-300 dark:bg-zinc-600"
          animate={{ y: [0, -5, 0] }}
          transition={{
            duration: 0.8,
            repeat: Infinity,
            delay: i * 0.15,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  )
}

const suggestionVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.07, delayChildren: 0.3 },
  },
}

const suggestionItem = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } },
}

export default function ChatPage() {
  const {
    activeSession,
    sendMessage,
    stopGeneration,
    isRecording,
    isTranscribing,
    startRecording,
    stopRecording,
    webSearchEnabled,
    setWebSearchEnabled,
  } = useChat()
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
        <div className="flex flex-col h-full items-center justify-center gap-5">
          <LumaSpin size="sm" />
          <motion.span
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-[12.5px] font-medium text-zinc-400 dark:text-zinc-500"
          >
            Loading conversation…
          </motion.span>
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell>
      <div className="flex flex-col h-full bg-white dark:bg-[#1C1C22]">

        <AnimatePresence mode="wait">
          {isEmpty ? (
            /* ── Empty state ── */
            <motion.div
              key="empty"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col flex-1 items-center justify-center px-4"
            >
              <div className="w-full max-w-3xl flex flex-col items-center">
                {/* Logo */}
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className="mb-4"
                >
                  <LomexAILogo className="w-10 h-10 rounded-2xl" />
                </motion.div>

                {/* Greeting */}
                <motion.h1
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1, duration: 0.4 }}
                  className="text-[22px] font-semibold text-zinc-800 dark:text-zinc-100 mb-6 tracking-tight text-center"
                >
                  {t('howCanIHelp')}
                </motion.h1>

                {/* Input */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15, duration: 0.4 }}
                  className="w-full mb-4"
                >
                  {activeSession?.isStreaming && activeSession?.statusMessage && (
                    <div className="flex items-center gap-2 px-4 py-2 text-xs text-gray-400 dark:text-white/40">
                      <div className="w-1.5 h-1.5 rounded-full bg-orange-400 animate-pulse" />
                      {activeSession.statusMessage}
                    </div>
                  )}
                  <ChatInput
                    onSend={sendMessage}
                    onStop={stopGeneration}
                    isStreaming={isStreaming}
                    isRecording={isRecording}
                    isTranscribing={isTranscribing}
                    onStartRecording={startRecording}
                    onStopRecording={stopRecording}
                    webSearchEnabled={webSearchEnabled}
                    onToggleWebSearch={() => setWebSearchEnabled((prev) => !prev)}
                  />
                </motion.div>

                {/* Suggestion chips */}
                <motion.div
                  variants={suggestionVariants}
                  initial="hidden"
                  animate="visible"
                  className="flex flex-wrap gap-2 justify-center"
                >
                  {SUGGESTIONS.map((s) => (
                    <motion.button
                      key={s.label}
                      variants={suggestionItem}
                      onClick={() => sendMessage(s.label)}
                      whileHover={{ scale: 1.02, y: -1 }}
                      whileTap={{ scale: 0.97 }}
                      className="
                        flex items-center gap-1.5 px-3.5 py-1.5 rounded-full
                        bg-zinc-50 dark:bg-zinc-800/80
                        border border-zinc-200 dark:border-zinc-700/60
                        text-[12.5px] font-medium text-zinc-500 dark:text-zinc-400
                        hover:bg-zinc-100 dark:hover:bg-zinc-700/80
                        hover:text-zinc-800 dark:hover:text-zinc-200
                        hover:border-zinc-300 dark:hover:border-zinc-600
                        transition-colors duration-150 select-none
                      "
                    >
                      <span className="text-zinc-400 dark:text-zinc-500">{s.icon}</span>
                      {s.label}
                    </motion.button>
                  ))}
                </motion.div>
              </div>
            </motion.div>

          ) : (
            /* ── Active chat ── */
            <motion.div
              key="active"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="flex flex-col flex-1 overflow-hidden"
            >
              <div className="flex-1 overflow-y-auto">
                <div className="max-w-3xl w-full mx-auto px-4 md:px-6 py-8 space-y-6">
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
                      <motion.div
                        key={msg.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                        className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        {msg.role === 'user' ? (
                          <div className="w-full flex justify-end">
                            <MemoizedChatMessage
                              message={msg}
                              isStreaming={false}
                              isAwaitingFirstToken={false}
                            />
                          </div>
                        ) : (
                          <div className="w-full text-[16px] font-medium leading-[1.75] text-zinc-800 dark:text-zinc-100">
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
                      </motion.div>
                    )
                  })}

                  <div ref={bottomRef} />
                </div>
              </div>

              {/* Input pinned at bottom */}
              <div className="shrink-0 w-full px-4 pb-5 pt-3 bg-gradient-to-t from-white dark:from-[#1C1C22] via-white/90 dark:via-[#1C1C22]/90 to-transparent">
                <div className="max-w-3xl mx-auto">
                  {activeSession?.isStreaming && activeSession?.statusMessage && (
                    <div className="flex items-center gap-2 px-4 py-2 text-xs text-gray-400 dark:text-white/40">
                      <div className="w-1.5 h-1.5 rounded-full bg-orange-400 animate-pulse" />
                      {activeSession.statusMessage}
                    </div>
                  )}
                  <ChatInput
                    onSend={sendMessage}
                    onStop={stopGeneration}
                    isStreaming={isStreaming}
                    isRecording={isRecording}
                    isTranscribing={isTranscribing}
                    onStartRecording={startRecording}
                    onStopRecording={stopRecording}
                    webSearchEnabled={webSearchEnabled}
                    onToggleWebSearch={() => setWebSearchEnabled((prev) => !prev)}
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </AppShell>
  )
}
