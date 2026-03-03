'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { mockUser } from '@/lib/mockData'
import { useChat } from '@/lib/ChatContext'
import { useI18n } from '@/lib/i18n'
import { tokenPercent } from '@/lib/utils'
import { Brain, ChartColumn, FileText, MessageSquare, Plus, Settings, Shield, ChevronLeft, ChevronRight, X } from 'lucide-react'

const Icons = {
  Plus,
  Chat: MessageSquare,
  Doc: FileText,
  Memory: Brain,
  Bar: ChartColumn,
  Gear: Settings,
  Shield,
  Collapse: ChevronLeft,
  Expand: ChevronRight,
}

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

  const navLink = (href, Icon, label) => {
    const active = pathname === href
    return (
      <Link
        href={href}
        onClick={handleNavClick}
        className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
          active ? 'bg-blue-50 text-blue-700 font-medium' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
        } ${collapsed ? 'justify-center' : ''}`}
        title={collapsed ? label : ''}
      >
        <span className="w-4 h-4 flex-shrink-0"><Icon /></span>
        {!collapsed && label}
      </Link>
    )
  }

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between'} px-4 py-4 border-b border-gray-100 flex-shrink-0`}>
        {!collapsed && <span className="font-semibold text-gray-900 text-base tracking-tight">Lomex</span>}
        <button 
          onClick={onToggle} 
          className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-md hover:bg-gray-100"
          title={collapsed ? 'Expand' : 'Collapse'}
        >
          {collapsed ? <Icons.Expand className="w-4 h-4" /> : <Icons.Collapse className="w-4 h-4" />}
        </button>
      </div>

      {/* Nav */}
      <nav className={`flex flex-col gap-0.5 p-3 flex-shrink-0 ${collapsed ? 'items-center' : ''}`}>
        <button
          onClick={handleNewChat}
          className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors w-full text-left ${
            isOnChatPage && !activeChatId
              ? 'bg-blue-50 text-blue-700 font-medium'
              : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
          } ${collapsed ? 'justify-center' : ''}`}
          title={collapsed ? t.newChat : ''}
        >
          <span className="w-4 h-4 flex-shrink-0"><Icons.Plus /></span>
          {!collapsed && t.newChat}
        </button>
        {navLink('/chat/history', Icons.Chat, t.chatHistory)}
        {navLink('/documents', Icons.Doc, t.documents)}
        {navLink('/memory', Icons.Memory, t.memory)}
        {navLink('/usage', Icons.Bar, t.usage)}
        {navLink('/settings', Icons.Gear, t.settings)}
      </nav>

      {/* Recent - only show when expanded */}
      {!collapsed && recentSessions.length > 0 && (
        <div className="px-3 pb-2 flex-shrink-0">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-400 px-3 mb-1">{t.recent}</p>
          <div className="flex flex-col gap-0.5">
            {recentSessions.map((s) => (
              <button
                key={s.id}
                onClick={() => handleOpenChat(s.id)}
                className={`px-3 py-1.5 text-sm rounded-md truncate transition-colors text-left w-full ${
                  activeChatId === s.id && isOnChatPage
                    ? 'bg-blue-50 text-blue-700 font-medium'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
                title={s.title}
              >
                {s.title}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex-1" />

      {/* Admin */}
      <div className={`px-3 pb-2 flex-shrink-0 ${collapsed ? 'flex justify-center' : ''}`}>
        <Link
          href="/control-tower"
          onClick={handleNavClick}
          className={`flex items-center gap-3 px-3 py-2 text-sm text-gray-500 hover:text-gray-800 hover:bg-gray-50 rounded-lg transition-colors ${
            collapsed ? 'justify-center' : ''
          }`}
          title={collapsed ? t.admin : ''}
        >
          <span className="w-4 h-4 flex-shrink-0"><Icons.Shield /></span>
          {!collapsed && t.admin}
        </Link>
      </div>

      {/* Token bar - simplified when collapsed */}
      {!collapsed ? (
        <div className="px-4 pb-3 flex-shrink-0">
          <div className="flex justify-between text-xs text-gray-500 mb-1">
            <span>{t.tokensUsed}</span>
            <span className="text-gray-700 font-medium">{Math.round(mockUser.tokensUsed / 1000)}k / {Math.round(mockUser.tokensTotal / 1000)}k</span>
          </div>
          <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div className="h-full bg-blue-500 rounded-full" style={{ width: `${pct}%` }} />
          </div>
        </div>
      ) : (
        <div className="px-3 pb-3 flex justify-center">
          <div className="w-6 h-6 relative" title={`${Math.round(mockUser.tokensUsed / 1000)}k / ${Math.round(mockUser.tokensTotal / 1000)}k tokens used`}>
            <svg className="w-6 h-6 transform -rotate-90">
              <circle
                cx="12"
                cy="12"
                r="10"
                fill="none"
                stroke="#E5E7EB"
                strokeWidth="2.5"
              />
              <circle
                cx="12"
                cy="12"
                r="10"
                fill="none"
                stroke="#3B82F6"
                strokeWidth="2.5"
                strokeDasharray={`${2 * Math.PI * 10}`}
                strokeDashoffset={`${2 * Math.PI * 10 * (1 - pct / 100)}`}
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>
      )}

      {/* User - compact when collapsed */}
      <div className={`border-t border-gray-100 px-4 py-3 flex items-center gap-3 flex-shrink-0 ${collapsed ? 'justify-center' : ''}`}>
        <div className="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center flex-shrink-0">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <circle cx="7" cy="5" r="2.5" stroke="#9CA3AF" strokeWidth="1.2"/>
            <path d="M2 12c0-2.8 2.2-5 5-5s5 2.2 5 5" stroke="#9CA3AF" strokeWidth="1.2" strokeLinecap="round"/>
          </svg>
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">{mockUser.name}</p>
            <p className="text-xs text-gray-500 truncate">{mockUser.plan}</p>
          </div>
        )}
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop sidebar */}
      <aside className={`hidden md:flex flex-col h-screen bg-white border-r border-gray-200 transition-all duration-200 flex-shrink-0 ${collapsed ? 'w-16' : 'w-56'}`}>
        {sidebarContent}
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={onMobileClose} />
          <aside className="absolute left-0 top-0 h-full w-64 bg-white shadow-xl flex flex-col">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  )
}