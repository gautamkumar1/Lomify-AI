'use client'
// components/layout/Sidebar.jsx

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { mockUser } from '@/lib/mockData'
import { useChat } from '@/lib/ChatContext'
import { useI18n } from '@/lib/i18n'
import { tokenPercent } from '@/lib/utils'
import {
  Brain, ChartColumn, FileText, MessageSquare,
  Plus, Settings, Shield, ChevronLeft, ChevronRight,
  User,
} from 'lucide-react'

/* ─── Tooltip shown when sidebar is collapsed ─── */
function Tooltip({ label }) {
  return (
    <span className="
      pointer-events-none absolute left-full ml-3 z-50
      px-2 py-1 rounded-md text-xs font-medium whitespace-nowrap
      bg-zinc-900 text-white shadow-lg
      opacity-0 group-hover:opacity-100
      translate-x-1 group-hover:translate-x-0
      transition-all duration-150
    ">
      {label}
    </span>
  )
}

/* ─── Nav link ─── */
function NavLink({ href, icon: Icon, label, active, collapsed, onClick }) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={`
        group relative flex items-center gap-2.5
        px-2.5 py-[7px] rounded-lg
        text-[13px] font-medium select-none
        transition-all duration-150
        ${active
          ? 'bg-zinc-900 text-white shadow-sm'
          : 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900'
        }
        ${collapsed ? 'justify-center' : ''}
      `}
    >
      <Icon
        className="w-[15px] h-[15px] flex-shrink-0"
        strokeWidth={active ? 2.2 : 1.8}
      />
      {!collapsed && <span className="truncate">{label}</span>}
      {collapsed && <Tooltip label={label} />}
    </Link>
  )
}

/* ─── Sidebar ─── */
export default function Sidebar({ collapsed, onToggle, mobileOpen, onMobileClose }) {
  const pathname = usePathname()
  const router = useRouter()
  const { t } = useI18n()
  const pct = tokenPercent(mockUser.tokensUsed, mockUser.tokensTotal)
  const { allSessions, activeChatId, startNewChat, openChat } = useChat()

  const isOnChatPage = pathname === '/chat'
  const recentSessions = allSessions.slice(0, 5)

  const handleNewChat = () => {
    startNewChat()
    onMobileClose?.()
    if (!isOnChatPage) router.push('/chat')
  }

  const handleOpenChat = (id) => {
    openChat(id)
    onMobileClose?.()
    if (!isOnChatPage) router.push('/chat')
  }

  const handleNavClick = () => onMobileClose?.()

  const navItems = [
    { href: '/chat/history', icon: MessageSquare, label: t.chatHistory },
    { href: '/documents',    icon: FileText,      label: t.documents   },
    { href: '/memory',       icon: Brain,         label: t.memory      },
    { href: '/usage',        icon: ChartColumn,   label: t.usage       },
    { href: '/settings',     icon: Settings,      label: t.settings    },
  ]

  const content = (
    <div className="flex flex-col h-full select-none">
      <div className="flex items-center justify-between h-12 px-3 flex-shrink-0 border-b border-zinc-200/70">
        <div className="flex items-center gap-2.5 min-w-0">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24" height="24"
            viewBox="0 0 24 24"
            fill="none"
            className="flex-shrink-0"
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
          {!collapsed && (
            <span className="font-bold text-[15px] tracking-tight text-zinc-900 whitespace-nowrap">
              LomexAI
            </span>
          )}
        </div>

      </div>

      {/* New Chat */}
      <div className={`px-3 pt-3 pb-1 ${collapsed ? 'flex justify-center' : ''}`}>
        <button
          onClick={handleNewChat}
          aria-label={t.newChat}
          className={`
            group relative flex items-center gap-2.5 w-full
            px-2.5 py-[7px] rounded-lg
            text-[13px] font-medium
            transition-all duration-150
            ${isOnChatPage && !activeChatId
              ? 'bg-zinc-900 text-white shadow-sm'
              : 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900'
            }
            ${collapsed ? 'justify-center' : ''}
          `}
        >
          <Plus className="w-[15px] h-[15px] flex-shrink-0" strokeWidth={2} />
          {!collapsed && t.newChat}
          {collapsed && <Tooltip label={t.newChat} />}
        </button>
      </div>

      {/* Nav */}
      <nav className={`flex flex-col gap-0.5 px-3 py-1 ${collapsed ? 'items-center' : ''}`}>
        {navItems.map(item => (
          <NavLink
            key={item.href}
            href={item.href}
            icon={item.icon}
            label={item.label}
            active={pathname === item.href}
            collapsed={collapsed}
            onClick={handleNavClick}
          />
        ))}
      </nav>

      {/* Recent sessions */}
      {!collapsed && recentSessions.length > 0 && (
        <>
          <div className="mx-4 my-2 border-t border-zinc-100" />
          <div className="px-3 pb-2 flex-shrink-0 overflow-hidden">
            <p className="px-2 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-zinc-400">
              {t.recent}
            </p>
            <div className="flex flex-col gap-0.5">
              {recentSessions.map((s) => (
                <button
                  key={s.id}
                  onClick={() => handleOpenChat(s.id)}
                  title={s.title}
                  className={`
                    flex items-center gap-2 px-2.5 py-[7px] w-full rounded-lg
                    text-[12.5px] font-medium text-left
                    transition-all duration-150
                    ${activeChatId === s.id && isOnChatPage
                      ? 'bg-zinc-900 text-white'
                      : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100'
                    }
                  `}
                >
                  <MessageSquare className="w-3 h-3 flex-shrink-0 opacity-40" strokeWidth={1.8} />
                  <span className="truncate">{s.title}</span>
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      <div className="flex-1" />

      {/* Admin */}
      <div className={`px-3 pb-1 ${collapsed ? 'flex justify-center' : ''}`}>
        <Link
          href="/control-tower"
          onClick={handleNavClick}
          className={`
            group relative flex items-center gap-2.5 w-full
            px-2.5 py-[7px] rounded-lg
            text-[13px] font-medium text-zinc-400
            hover:text-zinc-700 hover:bg-zinc-100
            transition-all duration-150
            ${collapsed ? 'justify-center' : ''}
          `}
        >
          <Shield className="w-[15px] h-[15px] flex-shrink-0" strokeWidth={1.8} />
          {!collapsed && t.admin}
          {collapsed && <Tooltip label={t.admin} />}
        </Link>
      </div>

      {/* Token usage */}
      <div className="px-3 pb-3 flex-shrink-0">
        {collapsed ? (
          <div
            className="flex justify-center"
            title={`${Math.round(mockUser.tokensUsed / 1000)}k / ${Math.round(mockUser.tokensTotal / 1000)}k tokens used`}
          >
            <svg className="w-7 h-7 -rotate-90" viewBox="0 0 28 28">
              <circle cx="14" cy="14" r="11" fill="none" stroke="#F4F4F5" strokeWidth="3" />
              <circle
                cx="14" cy="14" r="11"
                fill="none" stroke="#18181B" strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 11}`}
                strokeDashoffset={`${2 * Math.PI * 11 * (1 - pct / 100)}`}
              />
            </svg>
          </div>
        ) : (
          <div className="bg-zinc-50 border border-zinc-100 rounded-xl px-3 py-2.5">
            <div className="flex justify-between items-baseline mb-1.5">
              <span className="text-[11px] text-zinc-500 font-medium">{t.tokensUsed}</span>
              <span className="text-[11px] font-semibold text-zinc-800 tabular-nums">
                {Math.round(mockUser.tokensUsed / 1000)}k
                <span className="text-zinc-400 font-normal"> / {Math.round(mockUser.tokensTotal / 1000)}k</span>
              </span>
            </div>
            <div className="h-[3px] bg-zinc-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-zinc-900 rounded-full transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* User */}
      <div className={`
        border-t border-zinc-100 px-3 py-3
        flex items-center gap-2.5 flex-shrink-0
        ${collapsed ? 'justify-center' : ''}
      `}>
        <div className="
          w-7 h-7 rounded-full bg-zinc-100
          flex items-center justify-center flex-shrink-0
        ">
          <User className="w-4 h-4 text-zinc-500" strokeWidth={1.8} />
        </div>
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-zinc-900 truncate leading-snug">
              {mockUser.name}
            </p>
            <p className="text-[11px] text-zinc-400 truncate leading-snug capitalize">
              {mockUser.plan}
            </p>
          </div>
        )}
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop */}
      <aside className={`
        hidden md:flex flex-col h-screen
        bg-white border-r border-zinc-200/70
        transition-all duration-200 ease-in-out flex-shrink-0
        ${collapsed ? 'w-[60px]' : 'w-56'}
      `}>
        {content}
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-black/30 backdrop-blur-sm"
            onClick={onMobileClose}
          />
          <aside className="absolute left-0 top-0 h-full w-60 bg-white shadow-2xl flex flex-col">
            {content}
          </aside>
        </div>
      )}
    </>
  )
}