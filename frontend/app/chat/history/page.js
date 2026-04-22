'use client'
import { useState, useMemo, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useRouter } from 'next/navigation'
import AppShell from '@/components/layout/AppShell'
import { useChat } from '@/lib/ChatContext'
import { useDeleteConversationMutation, useGetChatHistoryQuery } from '@/lib/ApiSlice'
import {
  MessageSquare, Plus, Search, X, Trash2,
  SlidersHorizontal, LayoutList, LayoutGrid, Star, CheckSquare, Square,
  ChevronDown,
} from 'lucide-react'
import { errorFromAPI, showError } from '@/lib/toast'
import { motion, AnimatePresence } from 'framer-motion'
import { LumaSpin } from '@/components/ui/luma-spin'
import { PageWrapper, itemVariants } from '@/components/ui/page-wrapper'
import { PageScrollLayout } from '@/components/ui/page-scroll-layout'
import ConfirmModal from '@/components/ui/confirm-modal'

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────
function timeAgo(dateStr) {
  const diff  = Date.now() - new Date(dateStr).getTime()
  const mins  = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days  = Math.floor(diff / 86400000)
  if (mins  <  2) return 'Just now'
  if (mins  < 60) return `${mins}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days === 1) return 'Yesterday'
  if (days  <  7) return `${days}d ago`
  return new Date(dateStr).toLocaleDateString('en-SE', { month: 'short', day: 'numeric' })
}

function groupByDate(sessions) {
  const now       = new Date()
  const today     = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const yesterday = new Date(today.getTime() - 86400000)
  const weekAgo   = new Date(today.getTime() - 7 * 86400000)
  const groups    = { Today: [], Yesterday: [], 'Last 7 days': [], Older: [] }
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
    id:        c.conversation_id,
    title:     c.title || 'Untitled',
    createdAt: c.created_at,
    lastMsgAt: c.last_message_at,
    preview:   c.last_message_preview || '',
    msgCount:  c.message_count ?? 0,
    pinned:    false,
  }))
}

const DATE_FILTERS = ['All time', 'Today', 'This week', 'This month']
const SORT_OPTIONS = ['Newest', 'Oldest', 'Most messages']
const MSG_FILTERS  = ['Any length', 'Short (< 5)', 'Long (≥ 5)']

// ─────────────────────────────────────────────
// ChatCard — flat table-row style
// ─────────────────────────────────────────────
function ChatCard({ session, isActive, onOpen, onDelete, onPin, compact, selected, onSelect, bulkMode }) {
  return (
    <div
      onClick={() => bulkMode ? onSelect(session.id) : onOpen()}
      className={`
        group relative flex items-center gap-3 px-4 cursor-pointer
        ${compact ? 'py-2.5' : 'py-3'}
        transition-colors duration-150
        ${selected
          ? 'bg-zinc-100 dark:bg-zinc-800/60'
          : isActive
            ? 'bg-zinc-50 dark:bg-zinc-800/40'
            : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/30'
        }
      `}
    >
      {/* Bulk checkbox */}
      {bulkMode && (
        <div className="shrink-0">
          {selected
            ? <CheckSquare className="w-4 h-4 text-zinc-600 dark:text-zinc-400" strokeWidth={2} />
            : <Square className="w-4 h-4 text-zinc-300 dark:text-zinc-600" strokeWidth={2} />
          }
        </div>
      )}

      {/* Icon */}
      <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 bg-zinc-100 dark:bg-zinc-800 group-hover:bg-zinc-200 dark:group-hover:bg-zinc-700 transition-colors duration-150">
        <MessageSquare className="w-[13px] h-[13px] text-zinc-400 dark:text-zinc-500" strokeWidth={1.8} />
      </div>

      {/* Title + preview */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-4">
          <p className="text-[13px] font-semibold text-zinc-800 dark:text-zinc-200 truncate">
            {session.pinned && <Star className="inline w-3 h-3 text-zinc-500 mr-1 -mt-0.5" fill="currentColor" />}
            {session.title}
          </p>
          <span className="text-[11.5px] tabular-nums text-zinc-400 dark:text-zinc-500 shrink-0">
            {timeAgo(session.lastMsgAt)}
          </span>
        </div>
        {!compact && (
          <p className="text-[12px] text-zinc-400 dark:text-zinc-500 truncate mt-0.5">
            {session.preview.replace(/\*\*/g, '')}
          </p>
        )}
      </div>

      {/* Message count badge */}
      <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium text-zinc-400 dark:text-zinc-500 shrink-0 tabular-nums">
        <MessageSquare className="w-3 h-3" strokeWidth={1.8} />
        {session.msgCount}
      </span>

      {/* Action buttons */}
      {!bulkMode && (
        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onPin(session.id) }}
            className={`w-6 h-6 flex items-center justify-center rounded-md transition-all ${
              session.pinned
                ? 'text-zinc-500 dark:text-zinc-400'
                : 'text-zinc-300 dark:text-zinc-600 hover:text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-700'
            }`}
            title={session.pinned ? 'Unpin' : 'Pin'}
          >
            <Star className="w-3.5 h-3.5" strokeWidth={1.8} fill={session.pinned ? 'currentColor' : 'none'} />
          </button>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onDelete(session.id) }}
            className="w-6 h-6 flex items-center justify-center rounded-md text-zinc-300 dark:text-zinc-600 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all"
          >
            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} />
          </button>
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────
// Dropdown
// ─────────────────────────────────────────────
function Dropdown({ value, options, onChange, label }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className={`
          flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[12px] font-medium
          transition-all duration-150 whitespace-nowrap
          ${value !== options[0]
            ? 'border-zinc-400 dark:border-zinc-600 bg-zinc-700 text-white'
            : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-600'
          }
        `}
      >
        {label && <span className="text-zinc-400 dark:text-zinc-500 font-normal">{label}:</span>}
        {value}
        <ChevronDown className={`w-3 h-3 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute top-full mt-1 left-0 z-20 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl shadow-lg py-1 min-w-[140px]">
            {options.map(opt => (
              <button
                key={opt}
                type="button"
                onClick={() => { onChange(opt); setOpen(false) }}
                className={`
                  w-full text-left px-3 py-2 text-[12px] transition-colors
                  ${opt === value
                    ? 'text-zinc-900 dark:text-white font-semibold bg-zinc-50 dark:bg-zinc-700'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-700/50'
                  }
                `}
              >
                {opt}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────
export default function ChatHistoryPage() {
  const router = useRouter()
  const { activeChatId, openChat, deleteChat, startNewChat } = useChat()
  const { t } = useTranslation()
  const [deleteConversation] = useDeleteConversationMutation()

  const [search,     setSearch]     = useState('')
  const [dateFilter, setDateFilter] = useState('All time')
  const [sortBy,     setSortBy]     = useState('Newest')
  const [msgFilter,  setMsgFilter]  = useState('Any length')
  const [compact,    setCompact]    = useState(false)
  const [bulkMode,   setBulkMode]   = useState(false)
  const [selected,   setSelected]   = useState(new Set())
  const [pinnedIds,  setPinnedIds]  = useState(new Set())
  const [showFilters, setShowFilters] = useState(false)
  const [pendingDeleteIds, setPendingDeleteIds] = useState([])

  const { data, isLoading, isError, error } = useGetChatHistoryQuery()

  useEffect(() => {
    if (isError) errorFromAPI(error, 'FAILED_TO_LOAD_HISTORY')
  }, [isError, error])

  const allSessions = useMemo(() => {
    const sessions = normalizeHistory(data)
    return sessions.map(s => ({ ...s, pinned: pinnedIds.has(s.id) }))
  }, [data, pinnedIds])

  const togglePin = useCallback((id) => {
    setPinnedIds(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }, [])

  const toggleSelect = useCallback((id) => {
    setSelected(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }, [])

  const handleDeleteConversation = useCallback(async (id) => {
    try {
      await deleteConversation(id).unwrap()
    } catch (err) {
      showError('SOMETHING_WENT_WRONG', err?.data?.detail || 'Failed to delete conversation')
      return
    }
    deleteChat(id)
  }, [deleteConversation, deleteChat])

  const handleBulkDelete = () => {
    setPendingDeleteIds(Array.from(selected))
  }

  const handleConfirmDelete = async () => {
    for (const id of pendingDeleteIds) {
      // Keep sequence deterministic and preserve feedback per failure.
      // eslint-disable-next-line no-await-in-loop
      await handleDeleteConversation(id)
    }
    setPendingDeleteIds([])
    setSelected(new Set())
    setBulkMode(false)
  }

  const filtered = useMemo(() => {
    let list = [...allSessions]

    // Search
    const q = search.trim().toLowerCase()
    if (q) list = list.filter(s => s.title.toLowerCase().includes(q) || s.preview.toLowerCase().includes(q))

    // Date filter
    const now   = Date.now()
    const DAY   = 86400000
    if (dateFilter === 'Today')      list = list.filter(s => now - new Date(s.createdAt).getTime() < DAY)
    if (dateFilter === 'This week')  list = list.filter(s => now - new Date(s.createdAt).getTime() < 7 * DAY)
    if (dateFilter === 'This month') list = list.filter(s => now - new Date(s.createdAt).getTime() < 30 * DAY)

    // Message count filter
    if (msgFilter === 'Short (< 5)') list = list.filter(s => s.msgCount < 5)
    if (msgFilter === 'Long (≥ 5)')  list = list.filter(s => s.msgCount >= 5)

    // Sort
    if (sortBy === 'Newest')        list.sort((a, b) => new Date(b.lastMsgAt) - new Date(a.lastMsgAt))
    if (sortBy === 'Oldest')        list.sort((a, b) => new Date(a.lastMsgAt) - new Date(b.lastMsgAt))
    if (sortBy === 'Most messages') list.sort((a, b) => b.msgCount - a.msgCount)

    // Pinned always float to top
    list.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0))

    return list
  }, [allSessions, search, dateFilter, msgFilter, sortBy])

  const grouped    = useMemo(() => groupByDate(filtered), [filtered])
  const countLabel = `${allSessions.length} ${allSessions.length === 1 ? 'conversation' : 'conversations'}`
  const totalMsgs  = allSessions.reduce((acc, s) => acc + s.msgCount, 0)

  const activeFilterCount = [
    dateFilter !== 'All time',
    msgFilter  !== 'Any length',
    sortBy     !== 'Newest',
  ].filter(Boolean).length

  const handleOpen = (id) => { openChat(id); router.push('/chat') }
  const handleNew  = ()   => { startNewChat(); router.push('/chat') }

  return (
    <AppShell>
      <PageWrapper className="h-full min-h-0 flex flex-col">
      <PageScrollLayout
        header={(
          <>
        <div className="flex items-start justify-between mb-7 gap-4">
          <div>
            <h1 className="text-[22px] font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">
              {t('chatHistoryTitle')}
            </h1>
            <p className="text-[13px] text-zinc-400 dark:text-zinc-500 mt-0.5">
              {isLoading ? 'Loading…' : `${countLabel} · ${totalMsgs} messages total`}
            </p>
          </div>
          <button
            type="button"
            onClick={handleNew}
            className="
              flex items-center gap-1.5 bg-zinc-700/70 dark:bg-zinc-700/60 text-white
              text-[13px] font-medium px-3.5 py-2 rounded-lg
              hover:bg-zinc-700 dark:hover:bg-zinc-700/90 active:scale-95
              transition-all duration-150 shadow-sm shrink-0 cursor-pointer
            "
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
            <span className="hidden sm:inline">{t('newChat')}</span>
          </button>
        </div>

        <div className="relative mb-3">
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
              text-[13px] bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-100
              placeholder-zinc-400 dark:placeholder-zinc-500
              focus:outline-none focus:ring-2 focus:ring-zinc-200 dark:focus:ring-zinc-700
              focus:border-zinc-400 dark:focus:border-zinc-600 transition-all duration-150
            "
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors"
            >
              <X className="w-3.5 h-3.5" strokeWidth={2} />
            </button>
          )}
        </div>

        {/* ── Toolbar ── */}
        <div className="flex items-center gap-2 mb-5 flex-wrap">
          {/* Filter toggle */}
          <button
            type="button"
            onClick={() => setShowFilters(o => !o)}
            className={`
              flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[12px] font-medium transition-all relative
              ${showFilters || activeFilterCount > 0
                ? 'border-zinc-400 dark:border-zinc-600 bg-zinc-700 text-white'
                : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-600'
              }
            `}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" strokeWidth={2} />
            Filters
            {activeFilterCount > 0 && (
              <span className="w-4 h-4 rounded-full bg-white text-zinc-900 text-[10px] font-bold flex items-center justify-center ml-0.5">
                {activeFilterCount}
              </span>
            )}
          </button>

          {/* Density toggle */}
          <button
            type="button"
            onClick={() => setCompact(o => !o)}
            className={`
              flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[12px] font-medium transition-all
              ${compact
                ? 'border-zinc-400 dark:border-zinc-600 bg-zinc-700 text-white'
                : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-600'
              }
            `}
            title={compact ? 'Comfortable view' : 'Compact view'}
          >
            {compact ? <LayoutList className="w-3.5 h-3.5" strokeWidth={2} /> : <LayoutGrid className="w-3.5 h-3.5" strokeWidth={2} />}
            {compact ? 'Compact' : 'Comfortable'}
          </button>

          {/* Bulk select */}
          <button
            type="button"
            onClick={() => { setBulkMode(o => !o); setSelected(new Set()) }}
            className={`
              flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[12px] font-medium transition-all
              ${bulkMode
                ? 'border-zinc-400 dark:border-zinc-600 bg-zinc-700 text-white'
                : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:border-zinc-300 dark:hover:border-zinc-600'
              }
            `}
          >
            <CheckSquare className="w-3.5 h-3.5" strokeWidth={2} />
            Select
          </button>

          {/* Bulk actions */}
          {bulkMode && selected.size > 0 && (
            <button
              type="button"
              onClick={handleBulkDelete}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-[12px] font-medium transition-all hover:bg-red-100 dark:hover:bg-red-900/40"
            >
              <Trash2 className="w-3.5 h-3.5" strokeWidth={2} />
              Delete {selected.size}
            </button>
          )}
        </div>

        {/* ── Filter panel ── */}
        {showFilters && (
          <div className="flex flex-wrap gap-2 mb-5 p-3.5 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700 rounded-xl">
            <Dropdown value={dateFilter} options={DATE_FILTERS} onChange={setDateFilter} label="Date" />
            <Dropdown value={sortBy}     options={SORT_OPTIONS}  onChange={setSortBy}     label="Sort" />
            <Dropdown value={msgFilter}  options={MSG_FILTERS}   onChange={setMsgFilter}  label="Length" />
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={() => { setDateFilter('All time'); setSortBy('Newest'); setMsgFilter('Any length') }}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[12px] text-zinc-400 dark:text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors"
              >
                <X className="w-3 h-3" />
                Clear all
              </button>
            )}
          </div>
        )}
          </>
        )}
      >
        {/* ── Loading ── */}
        {isLoading && (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <LumaSpin size="sm" />
            <span className="text-[12.5px] text-zinc-400 dark:text-zinc-500">Loading conversations…</span>
          </div>
        )}

        {/* ── Empty ── */}
        {!isLoading && filtered.length === 0 && (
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
        {!isLoading && grouped.length > 0 && (
          <div className="space-y-4">
            {grouped.map(([label, sessions]) => (
              <div key={label} className="bg-white dark:bg-zinc-900/50 border border-zinc-200/80 dark:border-zinc-800/60 rounded-xl shadow-sm overflow-hidden">
                {/* Group header */}
                <div className="px-4 py-2 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-800/30">
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-zinc-400 dark:text-zinc-500">
                    {label}
                  </p>
                </div>
                {/* Rows */}
                <div className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
                  {sessions.map((session) => (
                    <ChatCard
                      key={session.id}
                      session={session}
                      isActive={session.id === activeChatId}
                      onOpen={() => handleOpen(session.id)}
                      onDelete={(id) => setPendingDeleteIds([id])}
                      onPin={togglePin}
                      compact={compact}
                      bulkMode={bulkMode}
                      selected={selected.has(session.id)}
                      onSelect={toggleSelect}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

      </PageScrollLayout>
      <ConfirmModal
        open={pendingDeleteIds.length > 0}
        title={t('deleteChat') || 'Delete chat'}
        description={
          pendingDeleteIds.length > 1
            ? `Delete ${pendingDeleteIds.length} chats permanently? This cannot be undone.`
            : 'Delete this chat permanently? This cannot be undone.'
        }
        confirmLabel={t('delete') || 'Delete'}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDeleteIds([])}
      />
      </PageWrapper>
    </AppShell>
  )
}