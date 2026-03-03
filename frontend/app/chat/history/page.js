'use client'
// app/chat/history/page.js

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import AppShell from '@/components/layout/AppShell'
import { useChat } from '@/lib/ChatContext'
import { useI18n } from '@/lib/i18n'

function timeAgo(dateStr, t) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)
  if (mins < 2) return t.justNow
  if (mins < 60) return `${mins}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days === 1) return t.yesterday
  if (days < 7) return `${days}d ago`
  return new Date(dateStr).toLocaleDateString('en-SE', { month: 'short', day: 'numeric' })
}

function groupByDate(sessions, t) {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const yesterday = new Date(today.getTime() - 86400000)
  const weekAgo = new Date(today.getTime() - 7 * 86400000)
  const groups = {
    [t.today]: [],
    [t.yesterday]: [],
    [t.last7Days]: [],
    [t.older]: [],
  }
  sessions.forEach((s) => {
    const d = new Date(s.createdAt)
    const day = new Date(d.getFullYear(), d.getMonth(), d.getDate())
    if (day >= today) groups[t.today].push(s)
    else if (day >= yesterday) groups[t.yesterday].push(s)
    else if (day >= weekAgo) groups[t.last7Days].push(s)
    else groups[t.older].push(s)
  })
  return Object.entries(groups).filter(([, items]) => items.length > 0)
}

function ChatCard({ session, isActive, onOpen, onDelete, t }) {
  const msgCount = session.messages.length
  const sourceCount = session.messages.filter((m) => m.sources?.length).length
  const preview = [...session.messages].reverse().find((m) => m.role === 'assistant')?.content
    || session.messages[0]?.content || ''

  return (
    <div
      onClick={onOpen}
      className={`group relative flex items-start gap-3 md:gap-4 px-4 md:px-5 py-4 rounded-xl border cursor-pointer transition-all ${
        isActive ? 'border-blue-200 bg-blue-50 shadow-sm' : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm'
      }`}
    >
      <div className={`w-8 h-8 md:w-9 md:h-9 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${
        isActive ? 'bg-blue-100' : 'bg-gray-100 group-hover:bg-gray-200 transition-colors'
      }`}>
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path d="M2 2a1 1 0 011-1h8a1 1 0 011 1v6a1 1 0 01-1 1H4L2 11V2z"
            stroke={isActive ? '#2563EB' : '#9CA3AF'} strokeWidth="1.2"/>
        </svg>
      </div>

      <div className="flex-1 min-w-0 pr-6">
        <div className="flex items-start justify-between gap-2">
          <p className={`text-sm font-medium truncate ${isActive ? 'text-blue-700' : 'text-gray-800'}`}>
            {session.title}
          </p>
          <span className="text-xs text-gray-400 flex-shrink-0">{timeAgo(session.createdAt, t)}</span>
        </div>
        <p className="text-xs text-gray-400 truncate mt-0.5">
          {preview.replace(/\*\*/g, '').slice(0, 80)}{preview.length > 80 ? '…' : ''}
        </p>
        <div className="flex items-center gap-3 mt-1.5">
          <span className="text-[10px] text-gray-400">{msgCount} {t.messages}</span>
          {sourceCount > 0 && <span className="text-[10px] text-gray-400">{sourceCount} {t.grounded}</span>}
          {session.messages.some((m) => m.memoryContextUsed) && (
            <span className="text-[10px] text-blue-400">● memory</span>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); onDelete(session.id) }}
        className="absolute top-3 right-3 w-6 h-6 flex items-center justify-center rounded-md text-gray-300 hover:text-red-400 hover:bg-red-50 transition-all opacity-0 group-hover:opacity-100"
        title={t.deleteChat}
      >
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
          <path d="M1.5 3h9M4 3V1.5h4V3M3.5 3v7a1 1 0 001 1h3a1 1 0 001-1V3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
        </svg>
      </button>
    </div>
  )
}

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
  const handleNew = () => { startNewChat(); router.push('/chat') }

  const count = allSessions.length
  const countLabel = `${count} ${count === 1 ? t.conversation : t.conversations}`

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto px-4 md:px-8 py-6 md:py-8">
        <div className="flex items-center justify-between mb-6 gap-3">
          <div>
            <h1 className="text-xl md:text-2xl font-semibold text-gray-900">{t.chatHistoryTitle}</h1>
            <p className="text-sm text-gray-500 mt-0.5">{countLabel}</p>
          </div>
          <button
            type="button"
            onClick={handleNew}
            className="flex items-center gap-2 bg-blue-600 text-white text-sm font-medium px-3 md:px-4 py-2 md:py-2.5 rounded-lg hover:bg-blue-700 transition-colors shadow-sm active:scale-95 flex-shrink-0"
          >
            <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
              <path d="M6.5 2v9M2 6.5h9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
            </svg>
            <span className="hidden sm:inline">{t.newChat}</span>
          </button>
        </div>

        {/* Search */}
        <div className="relative mb-6">
          <svg width="15" height="15" viewBox="0 0 15 15" fill="none" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
            <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.3"/>
            <path d="M9.5 9.5l3 3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
          </svg>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchConversations}
            className="w-full pl-10 pr-9 py-2.5 border border-gray-200 rounded-xl text-sm bg-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-300 transition-all"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 transition-colors p-0.5"
            >
              <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                <path d="M2 2l9 9M11 2L2 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </button>
          )}
        </div>

        {/* Empty */}
        {filtered.length === 0 && (
          <div className="text-center py-16">
            <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center mx-auto mb-3">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M2 4a1 1 0 011-1h14a1 1 0 011 1v9a1 1 0 01-1 1H6l-4 4V4z" stroke="#D1D5DB" strokeWidth="1.5"/>
              </svg>
            </div>
            <p className="text-sm font-medium text-gray-500 mb-1">
              {search ? t.noResults : t.noConversations}
            </p>
            <p className="text-xs text-gray-400">
              {search ? `${t.nothingMatched} "${search}"` : t.startNewChat}
            </p>
          </div>
        )}

        {/* Groups */}
        <div className="space-y-6">
          {grouped.map(([label, sessions]) => (
            <div key={label}>
              <p className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-3">{label}</p>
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
