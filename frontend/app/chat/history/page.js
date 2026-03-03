'use client'
import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import AppShell from '@/components/layout/AppShell'
import { useChat } from '@/lib/ChatContext'
import { useI18n } from '@/lib/i18n'
import {
  MessageSquare, Plus, Search, X,
  Trash2, Brain, FileSearch,
} from 'lucide-react'

function timeAgo(dateStr, t) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins  = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days  = Math.floor(diff / 86400000)
  if (mins < 2)   return t.justNow
  if (mins < 60)  return `${mins}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days === 1) return t.yesterday
  if (days < 7)   return `${days}d ago`
  return new Date(dateStr).toLocaleDateString('en-SE', { month: 'short', day: 'numeric' })
}

function groupByDate(sessions, t) {
  const now       = new Date()
  const today     = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const yesterday = new Date(today.getTime() - 86400000)
  const weekAgo   = new Date(today.getTime() - 7 * 86400000)
  const groups    = {
    [t.today]:    [],
    [t.yesterday]:[],
    [t.last7Days]:[],
    [t.older]:    [],
  }
  sessions.forEach((s) => {
    const d   = new Date(s.createdAt)
    const day = new Date(d.getFullYear(), d.getMonth(), d.getDate())
    if      (day >= today)     groups[t.today].push(s)
    else if (day >= yesterday) groups[t.yesterday].push(s)
    else if (day >= weekAgo)   groups[t.last7Days].push(s)
    else                       groups[t.older].push(s)
  })
  return Object.entries(groups).filter(([, items]) => items.length > 0)
}

/* ─── Chat card ─── */
function ChatCard({ session, isActive, onOpen, onDelete, t }) {
  const msgCount   = session.messages.length
  const srcCount   = session.messages.filter((m) => m.sources?.length).length
  const hasMemory  = session.messages.some((m) => m.memoryContextUsed)
  const preview    =
    [...session.messages].reverse().find((m) => m.role === 'assistant')?.content ||
    session.messages[0]?.content || ''

  return (
    <div
      onClick={onOpen}
      className={`
        group relative flex items-start gap-3.5 px-4 py-3.5
        rounded-xl border cursor-pointer
        transition-all duration-150
        ${isActive
          ? 'border-zinc-300 bg-zinc-900 shadow-md'
          : 'border-zinc-200 bg-white hover:border-zinc-300 hover:shadow-sm'
        }
      `}
    >
      {/* Icon */}
      <div className={`
        w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5
        transition-colors duration-150
        ${isActive
          ? 'bg-white/10'
          : 'bg-zinc-100 group-hover:bg-zinc-200'
        }
      `}>
        <MessageSquare
          className={`w-[15px] h-[15px] ${isActive ? 'text-white' : 'text-zinc-400'}`}
          strokeWidth={1.8}
        />
      </div>

      {/* Body */}
      <div className="flex-1 min-w-0 pr-7">
        {/* Title + time */}
        <div className="flex items-start justify-between gap-2">
          <p className={`text-[13px] font-semibold truncate ${isActive ? 'text-white' : 'text-zinc-800'}`}>
            {session.title}
          </p>
          <span className={`text-[11px] flex-shrink-0 tabular-nums ${isActive ? 'text-zinc-400' : 'text-zinc-400'}`}>
            {timeAgo(session.createdAt, t)}
          </span>
        </div>

        {/* Preview */}
        <p className={`text-[12px] truncate mt-0.5 ${isActive ? 'text-zinc-400' : 'text-zinc-400'}`}>
          {preview.replace(/\*\*/g, '').slice(0, 90)}{preview.length > 90 ? '…' : ''}
        </p>

        {/* Meta pills */}
        <div className="flex items-center gap-2 mt-2 flex-wrap">
          <span className={`
            inline-flex items-center gap-1 text-[10.5px] font-medium
            px-1.5 py-0.5 rounded-md
            ${isActive ? 'bg-white/10 text-zinc-300' : 'bg-zinc-100 text-zinc-500'}
          `}>
            <MessageSquare className="w-2.5 h-2.5" strokeWidth={2} />
            {msgCount} {t.messages}
          </span>

          {srcCount > 0 && (
            <span className={`
              inline-flex items-center gap-1 text-[10.5px] font-medium
              px-1.5 py-0.5 rounded-md
              ${isActive ? 'bg-white/10 text-zinc-300' : 'bg-zinc-100 text-zinc-500'}
            `}>
              <FileSearch className="w-2.5 h-2.5" strokeWidth={2} />
              {srcCount} {t.grounded}
            </span>
          )}

          {hasMemory && (
            <span className={`
              inline-flex items-center gap-1 text-[10.5px] font-medium
              px-1.5 py-0.5 rounded-md
              ${isActive ? 'bg-white/10 text-violet-300' : 'bg-violet-50 text-violet-500'}
            `}>
              <Brain className="w-2.5 h-2.5" strokeWidth={2} />
              memory
            </span>
          )}
        </div>
      </div>

      {/* Delete button */}
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); onDelete(session.id) }}
        title={t.deleteChat}
        className={`
          absolute top-3 right-3 w-6 h-6
          flex items-center justify-center rounded-md
          transition-all duration-150
          opacity-0 group-hover:opacity-100
          ${isActive
            ? 'text-zinc-400 hover:text-red-400 hover:bg-white/10'
            : 'text-zinc-300 hover:text-red-500 hover:bg-red-50'
          }
        `}
      >
        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} />
      </button>
    </div>
  )
}

/* ─── Page ─── */
export default function ChatHistoryPage() {
  const router = useRouter()
  const { allSessions, activeChatId, openChat, deleteChat, startNewChat } = useChat()
  const { t } = useI18n()
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    if (!search.trim()) return allSessions
    const q = search.toLowerCase()
    return allSessions.filter((s) =>
      s.title.toLowerCase().includes(q) ||
      s.messages.some((m) => m.content.toLowerCase().includes(q))
    )
  }, [allSessions, search])

  const grouped = useMemo(() => groupByDate(filtered, t), [filtered, t])

  const handleOpen = (id) => { openChat(id); router.push('/chat') }
  const handleNew  = ()  => { startNewChat(); router.push('/chat') }

  const count      = allSessions.length
  const countLabel = `${count} ${count === 1 ? t.conversation : t.conversations}`

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto px-4 md:px-8 py-7 md:py-10">

        {/* ── Header ── */}
        <div className="flex items-start justify-between mb-7 gap-4">
          <div>
            <h1 className="text-[22px] font-bold text-zinc-900 tracking-tight">
              {t.chatHistoryTitle}
            </h1>
            <p className="text-[13px] text-zinc-400 mt-0.5">{countLabel}</p>
          </div>
          <button
            type="button"
            onClick={handleNew}
            className="
              flex items-center gap-1.5
              bg-zinc-900 text-white
              text-[13px] font-medium
              px-3.5 py-2 rounded-lg
              hover:bg-zinc-700 active:scale-95
              transition-all duration-150 shadow-sm flex-shrink-0
            "
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
            <span className="hidden sm:inline">{t.newChat}</span>
          </button>
        </div>

        {/* ── Search ── */}
        <div className="relative mb-7">
          <Search
            className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-400 pointer-events-none"
            strokeWidth={2}
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchConversations}
            className="
              w-full pl-10 pr-9 py-2.5
              border border-zinc-200 rounded-xl
              text-[13px] bg-white text-zinc-800
              placeholder-zinc-400
              focus:outline-none focus:ring-2 focus:ring-zinc-200 focus:border-zinc-400
              transition-all duration-150
            "
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 transition-colors p-0.5"
            >
              <X className="w-3.5 h-3.5" strokeWidth={2} />
            </button>
          )}
        </div>

        {/* ── Empty state ── */}
        {filtered.length === 0 && (
          <div className="text-center py-20">
            <div className="w-12 h-12 bg-zinc-100 rounded-xl flex items-center justify-center mx-auto mb-3">
              <MessageSquare className="w-5 h-5 text-zinc-300" strokeWidth={1.5} />
            </div>
            <p className="text-[13px] font-semibold text-zinc-600 mb-1">
              {search ? t.noResults : t.noConversations}
            </p>
            <p className="text-[12px] text-zinc-400">
              {search ? `${t.nothingMatched} "${search}"` : t.startNewChat}
            </p>
          </div>
        )}

        {/* ── Grouped list ── */}
        <div className="space-y-7">
          {grouped.map(([label, sessions]) => (
            <div key={label}>
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-400 mb-2.5">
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
                    t={t}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>

      </div>
    </AppShell>
  )
}