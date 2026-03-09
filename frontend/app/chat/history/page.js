'use client'
import { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useRouter } from 'next/navigation'
import AppShell from '@/components/layout/AppShell'
import { useChat } from '@/lib/ChatContext'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
import { useGetChatHistoryQuery } from '@/lib/ApiSlice'
import {
  MessageSquare, Plus, Search, X, Trash2, Loader2,
} from 'lucide-react'

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins  = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days  = Math.floor(diff / 86400000)
  if (mins < 2) return 'Just now'
  if (mins  < 60) return `${mins}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days  ===1) return 'Yesterday'
  if (days  <  7) return `${days}d ago`
  return new Date(dateStr).toLocaleDateString('en-SE', { month: 'short', day: 'numeric' })
}

function groupByDate(sessions) {
  const now       = new Date()
  const today     = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const yesterday = new Date(today.getTime() - 86400000)
  const weekAgo   = new Date(today.getTime() - 7 * 86400000)
  const groups = { Today: [], Yesterday: [], 'Last 7 days': [], Older: [] }
  sessions.forEach((s) => {
    const d   = new Date(s.createdAt)
    const day = new Date(d.getFullYear(), d.getMonth(), d.getDate())
    if      (day >= today)     groups['Today'].push(s)
    else if (day >= yesterday) groups['Yesterday'].push(s)
    else if (day >= weekAgo)   groups['Last 7 days'].push(s)
    else                       groups['Older'].push(s)
  })
  return Object.entries(groups).filter(([, items]) => items.length > 0)
}

function normalizeHistory(data) {
  if (!data?.conversations) return []
  return data.conversations.map((c) => ({
    id:          c.conversation_id,
    title:       c.title || 'Untitled',
    createdAt:   c.created_at,
    lastMsgAt:   c.last_message_at,
    preview:     c.last_message_preview || '',
    msgCount:    c.message_count ?? 0,
  }))
}
function ChatCard({ session, isActive, onOpen, onDelete }) {
  return (
    <div
      onClick={onOpen}
      className={`
        group relative flex items-start gap-3.5 px-4 py-3.5
        rounded-xl border cursor-pointer transition-all duration-150
        ${isActive
          ? 'border-zinc-300 dark:border-zinc-600 bg-zinc-900 dark:bg-zinc-800 shadow-md'
          : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-600 hover:shadow-sm'
        }
      `}
    >
      {/* Icon */}
      <div className={`
        w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5
        transition-colors duration-150
        ${isActive ? 'bg-white/10 dark:bg-white/10' : 'bg-zinc-100 dark:bg-zinc-700 group-hover:bg-zinc-200 dark:group-hover:bg-zinc-600'}
      `}>
        <MessageSquare
          className={`w-[15px] h-[15px] ${isActive ? 'text-white' : 'text-zinc-400 dark:text-zinc-500'}`}
          strokeWidth={1.8}
        />
      </div>

      {/* Body */}
      <div className="flex-1 min-w-0 pr-7">
        {/* Title + time */}
        <div className="flex items-start justify-between gap-2">
          <p className={`text-[13px] font-semibold truncate ${isActive ? 'text-white' : 'text-zinc-800 dark:text-zinc-200'}`}>
            {session.title}
          </p>
          <span className="text-[11px] flex-shrink-0 tabular-nums text-zinc-400 dark:text-zinc-500">
            {timeAgo(session.lastMsgAt)}
          </span>
        </div>

        {/* Preview — strip markdown bold markers */}
        <p className={`text-[12px] line-clamp-2 mt-0.5 leading-relaxed ${isActive ? 'text-zinc-400' : 'text-zinc-400 dark:text-zinc-500'}`}>
          {session.preview.replace(/\*\*/g, '')}
        </p>

        {/* Message count pill */}
        <div className="flex items-center gap-2 mt-2">
          <span className={`
            inline-flex items-center gap-1 text-[10.5px] font-medium
            px-1.5 py-0.5 rounded-md
            ${isActive ? 'bg-white/10 text-zinc-300' : 'bg-zinc-100 dark:bg-zinc-700 text-zinc-500 dark:text-zinc-400'}
          `}>
            <MessageSquare className="w-2.5 h-2.5" strokeWidth={2} />
            {session.msgCount} messages
          </span>
        </div>
      </div>

      {/* Delete button */}
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); onDelete(session.id) }}
        className={`
          absolute top-3 right-3 w-6 h-6
          flex items-center justify-center rounded-md
          transition-all duration-150
          opacity-0 group-hover:opacity-100
          ${isActive
            ? 'text-zinc-400 hover:text-red-400 hover:bg-white/10'
            : 'text-zinc-300 dark:text-zinc-500 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20'
          }
        `}
      >
        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} />
      </button>
    </div>
  )
}

export default function ChatHistoryPage() {
  const router = useRouter()
  const { activeChatId, openChat, deleteChat, startNewChat } = useChat()
  const { t } = useTranslation()
  const [search, setSearch] = useState('')
  const { data, isLoading, isError, refetch } = useGetChatHistoryQuery()

  const allSessions = useMemo(() => normalizeHistory(data), [data])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return allSessions
    return allSessions.filter((s) =>
      s.title.toLowerCase().includes(q) ||
      s.preview.toLowerCase().includes(q)
    )
  }, [allSessions, search])

  const grouped    = useMemo(() => groupByDate(filtered), [filtered])
  const countLabel = `${allSessions.length} ${allSessions.length === 1 ? 'conversation' : 'conversations'}`

  const handleOpen = (id) => { openChat(id); router.push('/chat') }
  const handleNew  = ()   => { startNewChat(); router.push('/chat') }

  return (
    <ProtectedRoute>
      <AppShell>
        <div className="max-w-2xl mx-auto px-4 md:px-8 py-7 md:py-10">

          {/* ── Header ── */}
          <div className="flex items-start justify-between mb-7 gap-4">
            <div>
              <h1 className="text-[22px] font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">
                {t('chatHistoryTitle')}
              </h1>
              <p className="text-[13px] text-zinc-400 dark:text-zinc-500 mt-0.5">
                {isLoading ? 'Loading…' : countLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={handleNew}
              className="
                flex items-center gap-1.5 bg-zinc-900 dark:bg-zinc-700 text-white
                text-[13px] font-medium px-3.5 py-2 rounded-lg
                hover:bg-zinc-700 dark:hover:bg-zinc-600 active:scale-95
                transition-all duration-150 shadow-sm flex-shrink-0
              "
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
              <span className="hidden sm:inline">{t('newChat')}</span>
            </button>
          </div>

          {/* ── Search ── */}
          <div className="relative mb-7">
            <Search
              className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500 pointer-events-none"
              strokeWidth={2}
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('searchConversations')}
              className="
                w-full pl-10 pr-9 py-2.5 border border-zinc-200 dark:border-zinc-700 rounded-xl
                text-[13px] bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500
                focus:outline-none focus:ring-2 focus:ring-zinc-200 dark:focus:ring-zinc-700 focus:border-zinc-400 dark:focus:border-zinc-600
                transition-all duration-150
              "
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors p-0.5"
              >
                <X className="w-3.5 h-3.5" strokeWidth={2} />
              </button>
            )}
          </div>

          {/* ── Loading ── */}
          {isLoading && (
            <div className="flex items-center justify-center py-20 gap-2 text-zinc-400 dark:text-zinc-500">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="text-[13px]">Loading conversations…</span>
            </div>
          )}

          {/* ── Error ── */}
          {isError && !isLoading && (
            <div className="text-center py-20">
              <p className="text-[13px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1">Failed to load history</p>
              <button
                type="button"
                onClick={refetch}
                className="text-[12px] text-zinc-400 dark:text-zinc-500 underline hover:text-zinc-600 dark:hover:text-zinc-300"
              >
                Try again
              </button>
            </div>
          )}

          {/* ── Empty ── */}
          {!isLoading && !isError && filtered.length === 0 && (
            <div className="text-center py-20">
              <div className="w-12 h-12 bg-zinc-100 dark:bg-zinc-800 rounded-xl flex items-center justify-center mx-auto mb-3">
                <MessageSquare className="w-5 h-5 text-zinc-300 dark:text-zinc-600" strokeWidth={1.5} />
              </div>
              <p className="text-[13px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                {search ? t('noResults') : t('noConversations')}
              </p>
              <p className="text-[12px] text-zinc-400 dark:text-zinc-500">
                {search ? `${t('nothingMatched')} "${search}"` : t('startNewChat')}
              </p>
            </div>
          )}

          {/* ── Grouped list ── */}
          {!isLoading && !isError && grouped.length > 0 && (
            <div className="space-y-7">
              {grouped.map(([label, sessions]) => (
                <div key={label}>
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-400 dark:text-zinc-500 mb-2.5">
                    {label}
                  </p>
                  <div className="space-y-2">
                    {sessions.map((session) => (
                      <ChatCard
                        key={session.id}
                        session={session}
                        isActive={session.id === activeChatId}
                        onOpen={() => handleOpen(session.id)}
                        onDelete={deleteChat}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

        </div>
      </AppShell>
    </ProtectedRoute>
  )
}