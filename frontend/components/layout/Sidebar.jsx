'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useChat } from '@/lib/ChatContext'
import {
  Brain, ChartColumn, FileText, MessageSquare,
  SquarePen, Settings, Shield, LogOut, PanelLeftClose, PanelLeftOpen,
  Users, ScrollText, LayoutDashboard, GitBranch, ArrowLeft, Music, BarChart3, Globe,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { LomexAILogo } from '@/Icons/Icons'
import Cookies from 'js-cookie'
import { useMemo } from 'react'
import { useLogoutUserMutation, useGetMeQuery, useGetChatHistoryQuery } from '@/lib/ApiSlice'
import { motion, AnimatePresence } from 'framer-motion'

function Tooltip({ label }) {
  // CSS-only visibility — do not use motion opacity here: framer-motion's `animate`
  // would override Tailwind and keep labels visible when the sidebar is collapsed.
  return (
    <span
      className="
        pointer-events-none absolute left-full ml-3 z-50
        px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap
        bg-zinc-900 dark:bg-zinc-100 text-zinc-100 dark:text-zinc-900
        shadow-xl shadow-black/20
        opacity-0 invisible group-hover:opacity-100 group-hover:visible
        translate-x-1 group-hover:translate-x-0
        transition-all duration-200
      "
    >
      {label}
    </span>
  )
}

function NavItem({ href, icon: Icon, label, active, collapsed, onClick, onClickOverride }) {
  const handleClick = (e) => {
    if (onClickOverride) {
      e.preventDefault()
      onClickOverride()
    } else {
      onClick?.()
    }
  }
  return (
    <Link
      href={href}
      onClick={handleClick}
      className={`
        group relative flex items-center gap-3
        ${collapsed ? 'justify-center px-2' : 'px-3'} py-2 rounded-xl
        text-[13.5px] font-medium select-none
        transition-all duration-200
        ${active
          ? 'bg-orange-500/10 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400'
          : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 hover:text-zinc-900 dark:hover:text-zinc-100'
        }
      `}
    >
      {active && (
        <motion.span
          layoutId="sidebar-active-pill"
          className="absolute inset-0 rounded-xl bg-orange-500/10 dark:bg-orange-500/15"
          transition={{ type: 'spring', stiffness: 380, damping: 34 }}
        />
      )}
      <Icon
        className={`w-[17px] h-[17px] shrink-0 relative z-10 transition-colors duration-200 ${active ? 'text-orange-500 dark:text-orange-400' : ''}`}
        strokeWidth={active ? 2.2 : 1.7}
      />
      {!collapsed && (
        <span className="truncate relative z-10">{label}</span>
      )}
      {collapsed && <Tooltip label={label} />}
    </Link>
  )
}

/** Sidebar list: show up to this many recent conversations (10–20 range). */
const RECENT_CHATS_SIDEBAR_LIMIT = 18

function normalizeChatHistorySidebar(data) {
  if (!data?.conversations) return []
  return data.conversations.map((c) => ({
    id: String(c.conversation_id),
    title: (c.title && String(c.title).trim()) ? c.title : (c.last_message_preview?.slice(0, 48) || '…'),
    preview: c.last_message_preview || '',
  }))
}

export default function Sidebar({ collapsed, onToggle, mobileOpen, onMobileClose }) {
  const pathname = usePathname()
  const router = useRouter()
  const { t } = useTranslation()
  const { startNewChat, openChat, activeChatId } = useChat()
  const [logoutUser] = useLogoutUserMutation()
  const accessToken = Cookies.get('access_token')
  const { data: user } = useGetMeQuery(undefined, { skip: !accessToken })

  const isOnChatPage = pathname === '/chat'
  const isOnAdminPage = pathname.startsWith('/admin')
  const isAdmin = user?.is_superuser === true || user?.admin === true

  const { data: chatHistoryData, isLoading: chatHistoryLoading } = useGetChatHistoryQuery(undefined, {
    skip: !accessToken || isOnAdminPage,
    refetchOnFocus: true,
  })

  const recentChats = useMemo(() => {
    const rows = normalizeChatHistorySidebar(chatHistoryData)
    return rows.slice(0, RECENT_CHATS_SIDEBAR_LIMIT)
  }, [chatHistoryData])

  const handleNewChat = () => {
    startNewChat()
    onMobileClose?.()
    if (!isOnChatPage) router.push('/chat')
  }

  const handleNavClick = () => onMobileClose?.()

  const handleOpenRecentChat = (conversationId) => {
    openChat(conversationId)
    onMobileClose?.()
    if (!isOnChatPage) router.push('/chat')
  }

  const handleLogout = async () => {
    try {
      await logoutUser().unwrap()
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      Cookies.remove('access_token')
      Cookies.remove('refresh_token')
      Cookies.remove('is_admin')
      try {
        sessionStorage.removeItem('active_conversation_id')
        sessionStorage.removeItem('recent_conversation_ids')
      } catch {}
      router.push('/login')
    }
  }

  const navItems = [
    { href: '/chat', icon: SquarePen, label: t('newChat'), onClick: handleNewChat },
    { href: '/chat/history', icon: MessageSquare, label: t('chatHistory') },
    { href: '/documents', icon: FileText, label: t('documents') },
    { href: '/audio', icon: Music, label: t('audio') },
    // { href: '/memory', icon: Brain, label: t('memory') },
    { href: '/usage', icon: ChartColumn, label: t('usage') },
    { href: '/settings', icon: Settings, label: t('settings') },
  ]
  const adminNavItems = [
    { href: '/admin', icon: LayoutDashboard, label: t('dashboard') || 'Dashboard' },
    { href: '/admin/branches', icon: GitBranch, label: t('branches') || 'Branches' },
    { href: '/admin/tenants', icon: Users, label: t('tenants') || 'Tenants' },
    { href: '/admin/logs', icon: ScrollText, label: t('auditLogs') || 'Audit Logs' },
    { href: '/admin/token-usage', icon: BarChart3, label: t('tokenUsage') || 'Token Usage' },
    { href: '/admin/landing', icon: Globe, label: 'Landing CMS' },
  ]

  const renderNav = (isMobile = false) => {
    const isCollapsed = collapsed && !isMobile
    return (
      <div className="flex flex-col h-full min-w-0">

        {/* Header */}
        <div className={`
          flex items-center h-[58px] px-3 shrink-0
          ${isCollapsed ? 'justify-center' : 'justify-between'}
        `}>
          {!isCollapsed && (
            <div className="flex items-center gap-2.5 min-w-0 overflow-hidden">
              <LomexAILogo />
              <span className="font-semibold text-[15px] tracking-tight text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                LomexAI
              </span>
            </div>
          )}

          {isMobile ? (
            <button
              onClick={onMobileClose}
              className="w-8 h-8 flex items-center justify-center rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all duration-200"
              aria-label="Close menu"
            >
              <PanelLeftClose className="w-[17px] h-[17px]" strokeWidth={1.8} />
            </button>
          ) : (
            <button
              onClick={onToggle}
              aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className={`
                group relative items-center justify-center
                w-8 h-8 rounded-xl shrink-0
                text-zinc-400 dark:text-zinc-500
                hover:text-zinc-700 dark:hover:text-zinc-300
                hover:bg-zinc-100 dark:hover:bg-zinc-800
                transition-all duration-200
                hidden md:flex
              `}
            >
              {isCollapsed
                ? <PanelLeftOpen className="w-[17px] h-[17px]" strokeWidth={1.8} />
                : <PanelLeftClose className="w-[17px] h-[17px]" strokeWidth={1.8} />
              }
              {isCollapsed && <Tooltip label="Expand sidebar" />}
            </button>
          )}
        </div>

        {/* Nav */}
        <nav className="flex flex-col gap-0.5 px-2 py-1 flex-1 min-h-0 overflow-hidden">
          {isOnAdminPage ? (
            adminNavItems.map((item) => (
              <NavItem
                key={item.href}
                href={item.href}
                icon={item.icon}
                label={item.label}
                active={pathname === item.href}
                collapsed={isCollapsed}
                onClick={handleNavClick}
              />
            ))
          ) : (
            <>
              {navItems.map((item) => (
                <NavItem
                  key={item.href}
                  href={item.href}
                  icon={item.icon}
                  label={item.label}
                  active={pathname === item.href}
                  collapsed={isCollapsed}
                  onClick={handleNavClick}
                  onClickOverride={item.onClick}
                />
              ))}

              {!isCollapsed && (
                <div className="mt-auto pt-2 mx-1 border-t border-zinc-800 dark:border-zinc-800/60">
                  <div className="flex items-center justify-between gap-2 px-2 mb-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-600 truncate">
                      {t('recentChats')}
                    </span>
                    <Link
                      href="/chat/history"
                      onClick={handleNavClick}
                      className="shrink-0 text-[11px] font-semibold text-orange-600 dark:text-orange-400 hover:underline"
                    >
                      {t('seeAllChats')}
                    </Link>
                  </div>
                  {chatHistoryLoading && recentChats.length === 0 ? (
                    <p className="px-2 py-2 text-[12px] text-zinc-500 dark:text-zinc-500">
                      …
                    </p>
                  ) : recentChats.length === 0 ? (
                    <p className="px-2 pb-2 text-[12px] text-zinc-500 dark:text-zinc-500 leading-snug">
                      {t('noConversations')}
                    </p>
                  ) : (
                    <ul className="max-h-[min(42vh,300px)] overflow-y-auto space-y-0.5 pr-0.5">
                      {recentChats.map((c) => {
                        const isActive = isOnChatPage && activeChatId === c.id
                        const label = typeof c.title === 'string' ? c.title : String(c.title ?? '')
                        return (
                          <li key={c.id}>
                            <button
                              type="button"
                              onClick={() => handleOpenRecentChat(c.id)}
                              title={label}
                              className={`
                                w-full text-left px-2.5 py-1.5 rounded-lg transition-colors duration-150
                                ${isActive
                                  ? 'bg-orange-500/15 dark:bg-orange-500/20 text-zinc-900 dark:text-zinc-100'
                                  : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800/80'
                                }
                              `}
                            >
                              <span className="block text-[13px] font-medium leading-snug truncate">
                                {label || '…'}
                              </span>
                              {c.preview ? (
                                <span className="block text-[11px] text-zinc-500 dark:text-zinc-500 truncate mt-0.5">
                                  {c.preview}
                                </span>
                              ) : null}
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </div>
              )}

            </>
          )}
        </nav>

        {/* Footer */}
        <div>
          <div className="mx-3 mb-1 border-t border-zinc-800 dark:border-zinc-800/60" />
          <div className={`px-2 py-3 space-y-0.5 ${isCollapsed ? 'flex flex-col items-center' : ''}`}>
            {isOnAdminPage && (
              <button
                onClick={() => router.push('/chat')}
                className={`
                  group relative flex items-center
                  ${isCollapsed ? 'justify-center px-2' : 'px-3 gap-2.5'} py-2 rounded-xl w-full
                  text-[13px] font-medium
                  text-zinc-500 dark:text-zinc-400
                  hover:text-zinc-900 dark:hover:text-zinc-100
                  hover:bg-zinc-100 dark:hover:bg-zinc-800/80
                  transition-all duration-200
                `}
                title={t('backToApp') || 'Back to App'}
              >
                <ArrowLeft className="w-[17px] h-[17px] shrink-0" strokeWidth={1.8} />
                {!isCollapsed && <span>{t('backToApp') || 'Back to App'}</span>}
                {isCollapsed && <Tooltip label={t('backToApp') || 'Back to App'} />}
              </button>
            )}
            {isAdmin && !isOnAdminPage && (
              <button
                onClick={() => {
                  onMobileClose?.()
                  router.push('/admin')
                }}
                className={`
                  group relative flex items-center
                  ${isCollapsed ? 'justify-center px-2' : 'px-3 gap-2.5'} py-2 rounded-xl w-full
                  text-[13px] font-medium
                  text-zinc-500 dark:text-zinc-400
                  hover:text-zinc-900 dark:hover:text-zinc-100
                  hover:bg-zinc-100 dark:hover:bg-zinc-800/80
                  transition-all duration-200
                `}
                title={t('admin') || 'Admin'}
              >
                <Shield className="w-[17px] h-[17px] shrink-0" strokeWidth={1.8} />
                {!isCollapsed && <span>{t('admin') || 'Admin'}</span>}
                {isCollapsed && <Tooltip label={t('admin') || 'Admin'} />}
              </button>
            )}
            <button
              onClick={handleLogout}
              className={`
                group relative flex items-center
                ${isCollapsed ? 'justify-center px-2' : 'px-3 gap-2.5'} py-2 rounded-xl w-full
                text-[13px] font-medium
                text-zinc-500 dark:text-zinc-400
                hover:text-red-600 dark:hover:text-red-400
                hover:bg-red-50 dark:hover:bg-red-500/10
                transition-all duration-200
              `}
              title={t('logout') || 'Logout'}
            >
              <LogOut className="w-[17px] h-[17px] shrink-0" strokeWidth={1.8} />
              {!isCollapsed && <span>{t('logout') || 'Logout'}</span>}
              {isCollapsed && <Tooltip label={t('logout') || 'Logout'} />}
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={`
          hidden md:flex flex-col h-screen overflow-hidden
          bg-[#fffff] dark:bg-[#18181C]
          border-r border-zinc-800 dark:border-zinc-800/50
          shrink-0
          transition-[width] duration-200 ease-in-out
          ${collapsed ? 'w-[56px]' : 'w-[280px]'}
        `}
      >
        {renderNav(false)}
      </aside>

      {/* Mobile overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 md:hidden">
            <motion.div
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              onClick={onMobileClose}
            />
            <motion.aside
              className="absolute left-0 top-0 h-full w-[220px] bg-[#F7F7F5] dark:bg-[#18181C] shadow-2xl flex flex-col overflow-y-auto"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 340, damping: 34 }}
            >
              {renderNav(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  )
}
