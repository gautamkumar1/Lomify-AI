'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useChat } from '@/lib/ChatContext'
import {
  Brain, ChartColumn, FileText, MessageSquare,
  SquarePen, Settings, Shield, LogOut, PanelLeftClose, PanelLeftOpen,
  ChevronDown, Users, ScrollText, LayoutDashboard, GitBranch, ArrowLeft, Music,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { LomexAILogo } from '@/Icons/Icons'
import Cookies from 'js-cookie'
import { useState } from 'react'
import { useLogoutUserMutation, useGetMeQuery } from '@/lib/ApiSlice'

function Tooltip({ label }) {
  return (
    <span className="
      pointer-events-none absolute left-full ml-3 z-50
      px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap
      bg-zinc-900 dark:bg-zinc-100 text-zinc-100 dark:text-zinc-900
      shadow-xl shadow-black/20
      opacity-0 group-hover:opacity-100
      translate-x-1 group-hover:translate-x-0
      transition-all duration-200
    ">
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
        px-3 py-2 rounded-xl
        text-[13.5px] font-medium select-none
        transition-all duration-150
        ${active
          ? 'bg-orange-300 dark:bg-zinc-100 text-zinc-900 dark:text-zinc-900'
          : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100'
        }
        ${collapsed ? 'justify-center px-2' : ''}
      `}
    >
      <Icon
        className="w-[17px] h-[17px] shrink-0"
        strokeWidth={active ? 2.2 : 1.7}
      />
      {!collapsed && <span className="truncate">{label}</span>}
      {collapsed && <Tooltip label={label} />}
    </Link>
  )
}

const ADMIN_SUB_ITEMS = [
  { labelKey: 'dashboard', icon: LayoutDashboard, href: '/admin' },
  { labelKey: 'branches',  icon: GitBranch,       href: '/admin/branches' },
  { labelKey: 'tenants',   icon: Users,           href: '/admin/tenants' },
  { labelKey: 'auditLogs', icon: ScrollText,      href: '/admin/logs' },
]

function AdminSection({ collapsed, pathname, onNavClick, t }) {
  const isAnyAdminActive = pathname.startsWith('/admin')
  const [open, setOpen] = useState(isAnyAdminActive)

  if (collapsed) {
    return (
      <>
        <button
          onClick={() => setOpen(prev => !prev)}
          className={`
            group relative flex items-center justify-center w-full
            px-2 py-2 rounded-xl
            text-[13.5px] font-medium select-none
            transition-all duration-150
            ${isAnyAdminActive
              ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
              : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100'
            }
          `}
        >
          <Shield className="w-[17px] h-[17px] shrink-0" strokeWidth={isAnyAdminActive ? 2.2 : 1.7} />
          <Tooltip label={t('admin')} />
        </button>

        {open && ADMIN_SUB_ITEMS.map(item => {
          const Icon = item.icon
          const isActive = pathname === item.href
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavClick}
              className={`
                group relative flex items-center justify-center w-full
                px-2 py-2 rounded-xl
                text-[13.5px] font-medium select-none
                transition-all duration-150
                ${isActive
                  ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                  : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100'
                }
              `}
            >
              <Icon className="w-[17px] h-[17px] shrink-0" strokeWidth={isActive ? 2.2 : 1.7} />
              <Tooltip label={t(item.labelKey)} />
            </Link>
          )
        })}
      </>
    )
  }

  return (
    <>
      {/* Admin toggle — exact same pill style as NavItem, with chevron */}
      <button
        onClick={() => setOpen(prev => !prev)}
        className={`
          group relative flex items-center gap-3 w-full
          px-3 py-2 rounded-xl
          text-[13.5px] font-medium select-none
          transition-all duration-150
          ${isAnyAdminActive
            ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
            : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100'
          }
        `}
      >
        <Shield
          className="w-[17px] h-[17px] shrink-0"
          strokeWidth={isAnyAdminActive ? 2.2 : 1.7}
        />
        <span className="flex-1 text-left truncate">{t('admin')}</span>
        <ChevronDown
          className={`
            w-3.5 h-3.5 shrink-0 transition-transform duration-200
            ${isAnyAdminActive ? 'text-white/60 dark:text-zinc-900/50' : 'text-zinc-400'}
            ${open ? 'rotate-180' : ''}
          `}
          strokeWidth={2}
        />
      </button>

      {/* Sub-items — identical NavItem styling, indented with pl-3 */}
      <div
        className={`
          overflow-hidden transition-all duration-200 ease-in-out
          ${open ? 'max-h-96 opacity-100 mt-0.5' : 'max-h-0 opacity-0'}
        `}
      >
        <div className="flex flex-col gap-0.5 pl-3">
          {ADMIN_SUB_ITEMS.map(item => {
            const Icon = item.icon
            const isActive = pathname === item.href
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavClick}
                className={`
                  group relative flex items-center gap-3
                  px-3 py-2 rounded-xl
                  text-[13.5px] font-medium select-none
                  transition-all duration-150
                  ${isActive
                    ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                    : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100'
                  }
                `}
              >
                <Icon
                  className="w-[17px] h-[17px] shrink-0"
                  strokeWidth={isActive ? 2.2 : 1.7}
                />
                <span className="truncate">{t(item.labelKey)}</span>
              </Link>
            )
          })}
        </div>
      </div>
    </>
  )
}

export default function Sidebar({ collapsed, onToggle, mobileOpen, onMobileClose }) {
  const pathname = usePathname()
  const router = useRouter()
  const { t } = useTranslation()
  const { startNewChat } = useChat()
  const [logoutUser] = useLogoutUserMutation()
  const accessToken = Cookies.get('access_token')
  const { data: user } = useGetMeQuery(undefined, { skip: !accessToken })

  const isOnChatPage = pathname === '/chat'
  const isOnAdminPage = pathname.startsWith('/admin')
  const isAdmin = user?.is_superuser === true || user?.admin === true

  const handleNewChat = () => {
    startNewChat()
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
    { href: '/memory', icon: Brain, label: t('memory') },
    { href: '/usage', icon: ChartColumn, label: t('usage') },
    { href: '/settings', icon: Settings, label: t('settings') },
  ]
  const adminNavItems = [
    { href: '/admin', icon: LayoutDashboard, label: t('dashboard') || 'Dashboard' },
    { href: '/admin/branches', icon: GitBranch, label: t('branches') || 'Branches' },
    { href: '/admin/tenants', icon: Users, label: t('tenants') || 'Tenants' },
    { href: '/admin/logs', icon: ScrollText, label: t('auditLogs') || 'Audit Logs' },
  ]

  const renderNav = (isMobile = false) => {
    const isCollapsed = collapsed && !isMobile
    return (
    <div className="flex flex-col h-full">

      {/* Header */}
      <div className={`
        flex items-center h-14 px-3 shrink-0
        ${isCollapsed ? 'justify-center' : 'justify-between'}
      `}>
        {!isCollapsed && (
          <div className="flex items-center gap-2.5 min-w-0">
            <LomexAILogo />
            <span className="font-semibold text-[15px] tracking-tight text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
              LomexAI
            </span>
          </div>
        )}

          {isMobile ? (
            <button
              onClick={onMobileClose}
              className="w-8 h-8 flex items-center justify-center rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all duration-150"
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
            transition-all duration-150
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
      <nav className="flex flex-col gap-0.5 px-2 py-1">
        {isOnAdminPage ? (
          adminNavItems.map(item => (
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
            {navItems.map(item => (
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

            {isAdmin && (
              <div className="mx-1 my-1 border-t border-zinc-200/60 dark:border-zinc-800/60" />
            )}

            {isAdmin && (
              <AdminSection
                collapsed={isCollapsed}
                pathname={pathname}
                onNavClick={handleNavClick}
                t={t}
              />
            )}
          </>
        )}
      </nav>

      <div className="flex-1" />

        <div className="mx-3 mb-1 border-t border-zinc-200/60 dark:border-zinc-800/60" />
        <div className={`px-2 py-3 ${isCollapsed ? 'flex justify-center' : ''}`}>
        {isOnAdminPage && (
          <button
            onClick={() => router.push('/chat')}
            className={`
      group relative flex items-center justify-center
      p-2 rounded-xl
      text-zinc-400 dark:text-zinc-500
      hover:text-zinc-700 dark:hover:text-zinc-300
      hover:bg-zinc-100 dark:hover:bg-zinc-800
      transition-all duration-150
      ${!isCollapsed ? 'w-full mb-1' : ''}
    `}
            title={t('backToApp') || 'Back to App'}
          >
            <ArrowLeft className="w-[17px] h-[17px]" strokeWidth={1.8} />
            {!isCollapsed && (
              <span className="ml-2 text-[13px] font-medium">{t('backToApp') || 'Back to App'}</span>
            )}
            {isCollapsed && <Tooltip label={t('backToApp') || 'Back to App'} />}
          </button>
        )}
        <button
          onClick={handleLogout}
          className={`
      group relative flex items-center justify-center
      p-2 rounded-xl
      text-zinc-400 dark:text-zinc-500
      hover:text-zinc-700 dark:hover:text-zinc-300
      hover:bg-zinc-100 dark:hover:bg-zinc-800
      transition-all duration-150
      ${!isCollapsed ? 'w-full' : ''}
    `}
          title={t('logout') || 'Logout'}
        >
          <LogOut className="w-[17px] h-[17px]" strokeWidth={1.8} />
          {!isCollapsed && (
            <span className="ml-2 text-[13px] font-medium">{t('logout') || 'Logout'}</span>
          )}
          {isCollapsed && <Tooltip label={t('logout') || 'Logout'} />}
        </button>
      </div>
    </div>
  )
}

  return (
    <>
      {/* Desktop sidebar */}
      <aside className={`
        hidden md:flex flex-col h-screen
        bg-[#F5F5F3] dark:bg-[#1A1A20]
        border-r border-zinc-200/50 dark:border-zinc-800/50
        transition-all duration-200 ease-in-out shrink-0
        ${collapsed ? 'w-14' : 'w-[220px]'}
      `}>
        {renderNav(false)}
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={onMobileClose}
          />
          <aside className="absolute left-0 top-0 h-full w-[220px] bg-[#F5F5F3] dark:bg-[#1A1A20] shadow-2xl flex flex-col overflow-y-auto">
            {renderNav(true)}
          </aside>
        </div>
      )}
    </>
  )
}