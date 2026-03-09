'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { mockUser } from '@/lib/mockData'
import { useChat } from '@/lib/ChatContext'
import { tokenPercent } from '@/lib/utils'
import {
  Brain, ChartColumn, FileText, MessageSquare,
  Plus, Settings, Shield, ChevronLeft, ChevronRight,
  User, LogOut,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { LomexAILogo} from '@/Icons/Icons'
import Cookies from 'js-cookie'
import { useLogoutUserMutation, useGetMeQuery } from '@/lib/ApiSlice'

function Tooltip({ label }) {
  return (
    <span className="
      pointer-events-none absolute left-full ml-3 z-50
      px-2 py-1 rounded-md text-xs font-medium whitespace-nowrap
      bg-zinc-900 dark:bg-zinc-700 text-white shadow-lg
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
        px-2.5 py-1.75 rounded-lg
        text-[13px] font-medium select-none
        transition-all duration-150
        ${active
          ? 'bg-zinc-500 dark:bg-zinc-700 text-white shadow-sm'
          : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100'
        }
        ${collapsed ? 'justify-center' : ''}
      `}
    >
      <Icon
        className="w-3.75 h-3.75 shrink-0"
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
  const { t } = useTranslation()
  const pct = tokenPercent(mockUser.tokensUsed, mockUser.tokensTotal)
  const { allSessions, activeChatId, startNewChat, openChat } = useChat()
  const [logoutUser] = useLogoutUserMutation()
  const accessToken = Cookies.get('access_token')
  const isAdminCookie = Cookies.get('is_admin')
    
  const { data: user } = useGetMeQuery(undefined, {
    skip: !accessToken,
  })

  const isOnChatPage = pathname === '/chat'
  const recentSessions = allSessions.slice(0, 5)
  
  // Check if user is admin
  const isAdmin = isAdminCookie === 'true' || user?.is_superuser === true || user?.admin === true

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
  const handleLogout = async () => {
    try {
      await logoutUser().unwrap()
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      Cookies.remove('access_token')
      Cookies.remove('refresh_token')
      Cookies.remove('is_admin')
      router.push('/login')
    }
  }

  const navItems = [
    { href: '/chat/history', icon: MessageSquare, label: t('chatHistory') },
    { href: '/documents',    icon: FileText,      label: t('documents')   },
    { href: '/memory',       icon: Brain,         label: t('memory')      },
    { href: '/usage',        icon: ChartColumn,   label: t('usage')       },
    { href: '/settings',     icon: Settings,      label: t('settings')    },
  ]

  const content = (
    <div className="flex flex-col h-full select-none">
      <div className="flex items-center justify-between h-12 px-3 shrink-0 border-b border-zinc-200/70 dark:border-zinc-800/70">
        <div className="flex items-center gap-2.5 min-w-0">
           <LomexAILogo/>
          {!collapsed && (
            <span className="font-bold text-[15px] tracking-tight text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
              LomexAI
            </span>
          )}
        </div>

      </div>

      {/* New Chat */}
      <div className={`px-3 pt-3 pb-1 ${collapsed ? 'flex justify-center' : ''}`}>
        <button
          onClick={handleNewChat}
          aria-label={t('newChat')}
          className={`
            group relative flex items-center gap-2.5 w-full
            px-2.5 py-1.75 rounded-lg
            text-[13px] font-medium
            transition-all duration-150
            ${isOnChatPage && !activeChatId
              ? 'bg-zinc-500 dark:bg-zinc-700 text-white shadow-sm'
              : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100'
            }
            ${collapsed ? 'justify-center' : ''}
          `}
        >
          <Plus className="w-3.75 h-3.75 shrink-0" strokeWidth={2} />
          {!collapsed && t('newChat')}
          {collapsed && <Tooltip label={t('newChat')} />}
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
          <div className="mx-4 my-2 border-t border-zinc-100 dark:border-zinc-800" />
          <div className="px-3 pb-2 shrink-0 overflow-hidden">
            <p className="px-2 mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
              {t.recent}
            </p>
            <div className="flex flex-col gap-0.5">
              {recentSessions.map((s) => (
                <button
                  key={s.id}
                  onClick={() => handleOpenChat(s.id)}
                  title={s.title}
                  className={`
                    flex items-center gap-2 px-2.5 py-1.75 w-full rounded-lg
                    text-[12.5px] font-medium text-left
                    transition-all duration-150
                    ${activeChatId === s.id && isOnChatPage
                      ? 'bg-zinc-900 dark:bg-zinc-700 text-white'
                      : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }
                  `}
                >
                  <MessageSquare className="w-3 h-3 shrink-0 opacity-40" strokeWidth={1.8} />
                  <span className="truncate">{s.title}</span>
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      <div className="flex-1" />

      {/* Admin - Only show if user is admin */}
      {isAdmin && (
        <div className={`px-3 pb-1 ${collapsed ? 'flex justify-center' : ''}`}>
          <Link
            href="/control-tower"
            onClick={handleNavClick}
            className={`
              group relative flex items-center gap-2.5 w-full
              px-2.5 py-1.75 rounded-lg
              text-[13px] font-medium
              transition-all duration-150
              ${pathname === '/control-tower'
                ? 'bg-zinc-500 dark:bg-zinc-700 text-white shadow-sm'
                : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100'
              }
              ${collapsed ? 'justify-center' : ''}
            `}
          >
            <Shield className="w-3.75 h-3.75 shrink-0" strokeWidth={pathname === '/control-tower' ? 2.2 : 1.8} />
            {!collapsed && t('admin')}
            {collapsed && <Tooltip label={t('admin')} />}
          </Link>
        </div>
      )}

      {isAdmin && (<div className="px-3 pb-3 shrink-0">
        {collapsed ? (
          <div
            className="flex justify-center"
            title={`${Math.round(mockUser.tokensUsed / 1000)}k / ${Math.round(mockUser.tokensTotal / 1000)}k tokens used`}
          >
            <svg className="w-7 h-7 -rotate-90" viewBox="0 0 28 28">
              <circle cx="14" cy="14" r="11" fill="none" stroke="currentColor" className="text-zinc-200 dark:text-zinc-700" strokeWidth="3" />
              <circle
                cx="14" cy="14" r="11"
                fill="none" stroke="currentColor" className="text-zinc-900 dark:text-zinc-400" strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 11}`}
                strokeDashoffset={`${2 * Math.PI * 11 * (1 - pct / 100)}`}
              />
            </svg>
          </div>
        ) : (
          <div className="bg-zinc-50 dark:bg-zinc-800 border border-zinc-100 dark:border-zinc-700 rounded-xl px-3 py-2.5">
            <div className="flex justify-between items-baseline mb-1.5">
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium">{t('tokensUsed')}</span>
              <span className="text-[11px] font-semibold text-zinc-800 dark:text-zinc-200 tabular-nums">
                {Math.round(mockUser.tokensUsed / 1000)}k
                <span className="text-zinc-400 dark:text-zinc-500 font-normal"> / {Math.round(mockUser.tokensTotal / 1000)}k</span>
              </span>
            </div>
            <div className="h-0.75 bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-zinc-900 dark:bg-zinc-600 rounded-full transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        )}
      </div>)}

      <div className={`
        border-t border-zinc-100 dark:border-zinc-800 px-3 py-3
        flex items-center gap-2.5 shrink-0
        ${collapsed ? 'justify-center' : ''}
      `}>
        {/* <div className="
          w-7 h-7 rounded-full bg-zinc-100 dark:bg-zinc-800
          flex items-center justify-center shrink-0
        ">
          <User className="w-4 h-4 text-zinc-500 dark:text-zinc-400" strokeWidth={1.8} />
        </div>
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-zinc-900 dark:text-zinc-100 truncate leading-snug">
              {user?.full_name || mockUser.name}
            </p>
            <p className="text-[11px] text-zinc-400 dark:text-zinc-500 truncate leading-snug capitalize">
              {mockUser.plan}
            </p>
          </div>
        )} */}
        <button
          onClick={handleLogout}
          className={`
            group relative flex items-center gap-2.5
            px-2.5 py-1.75 rounded-lg
            text-[13px] font-medium text-zinc-500 dark:text-zinc-400
            hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800
            transition-all duration-150
            ${collapsed ? 'justify-center' : ''}
          `}
          title={t('logout') || 'Logout'}
        >
          <LogOut className="w-3.75 h-3.75 shrink-0" strokeWidth={1.8} />
          {!collapsed && <span>{t('logout') || 'Logout'}</span>}
          {collapsed && <Tooltip label={t('logout') || 'Logout'} />}
        </button>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop */}
      <aside className={`
        hidden md:flex flex-col h-screen
        bg-white dark:bg-zinc-900 border-r border-zinc-200/70 dark:border-zinc-800/70
        transition-all duration-200 ease-in-out shrink-0
        ${collapsed ? 'w-15' : 'w-56'}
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
          <aside className="absolute left-0 top-0 h-full w-60 bg-white dark:bg-zinc-900 shadow-2xl flex flex-col">
            {content}
          </aside>
        </div>
      )}
    </>
  )
}