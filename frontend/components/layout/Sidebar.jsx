'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useChat } from '@/lib/ChatContext'
import {
  Brain, ChartColumn, FileText, MessageSquare,
  SquarePen, Settings, Shield, LogOut, PanelLeftClose, PanelLeftOpen,
  ChevronDown, Users, ScrollText, LayoutDashboard, GitBranch, ArrowLeft, Music, BarChart3,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { LomexAILogo } from '@/Icons/Icons'
import Cookies from 'js-cookie'
import { useState } from 'react'
import { useLogoutUserMutation, useGetMeQuery } from '@/lib/ApiSlice'
import { motion, AnimatePresence } from 'framer-motion'

function Tooltip({ label }) {
  return (
    <motion.span
      initial={{ opacity: 0, x: -4 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -4 }}
      transition={{ duration: 0.14 }}
      className="
        pointer-events-none absolute left-full ml-3 z-50
        px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap
        bg-zinc-900 dark:bg-zinc-100 text-zinc-100 dark:text-zinc-900
        shadow-xl shadow-black/20
        opacity-0 group-hover:opacity-100
        translate-x-1 group-hover:translate-x-0
        transition-all duration-200
      "
    >
      {label}
    </motion.span>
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
        transition-all duration-200
        ${active
          ? 'bg-orange-500/10 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400'
          : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 hover:text-zinc-900 dark:hover:text-zinc-100'
        }
        ${collapsed ? 'justify-center px-2' : ''}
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

const ADMIN_SUB_ITEMS = [
  { labelKey: 'dashboard', icon: LayoutDashboard, href: '/admin' },
  { labelKey: 'branches',  icon: GitBranch,       href: '/admin/branches' },
  { labelKey: 'tenants',   icon: Users,           href: '/admin/tenants' },
  { labelKey: 'auditLogs', icon: ScrollText,      href: '/admin/logs' },
  { labelKey: 'tokenUsage', icon: BarChart3,      href: '/admin/token-usage' },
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
            transition-all duration-200
            ${isAnyAdminActive
              ? 'bg-orange-500/10 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400'
              : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 hover:text-zinc-900 dark:hover:text-zinc-100'
            }
          `}
        >
          <Shield className="w-[17px] h-[17px] shrink-0" strokeWidth={isAnyAdminActive ? 2.2 : 1.7} />
          <Tooltip label={t('admin')} />
        </button>

        <AnimatePresence>
          {open && ADMIN_SUB_ITEMS.map((item, i) => {
            const Icon = item.icon
            const isActive = pathname === item.href
            return (
              <motion.div
                key={item.href}
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.92 }}
                transition={{ duration: 0.15, delay: i * 0.04 }}
              >
                <Link
                  href={item.href}
                  onClick={onNavClick}
                  className={`
                    group relative flex items-center justify-center w-full
                    px-2 py-2 rounded-xl
                    text-[13.5px] font-medium select-none
                    transition-all duration-200
                    ${isActive
                      ? 'bg-orange-500/10 text-orange-600 dark:text-orange-400'
                      : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 hover:text-zinc-900 dark:hover:text-zinc-100'
                    }
                  `}
                >
                  <Icon className="w-[17px] h-[17px] shrink-0" strokeWidth={isActive ? 2.2 : 1.7} />
                  <Tooltip label={t(item.labelKey)} />
                </Link>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </>
    )
  }

  return (
    <>
      <button
        onClick={() => setOpen(prev => !prev)}
        className={`
          group relative flex items-center gap-3 w-full
          px-3 py-2 rounded-xl
          text-[13.5px] font-medium select-none
          transition-all duration-200
          ${isAnyAdminActive
            ? 'bg-orange-500/10 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400'
            : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 hover:text-zinc-900 dark:hover:text-zinc-100'
          }
        `}
      >
        <Shield
          className="w-[17px] h-[17px] shrink-0"
          strokeWidth={isAnyAdminActive ? 2.2 : 1.7}
        />
        <span className="flex-1 text-left truncate">{t('admin')}</span>
        <motion.div
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.2 }}
        >
          <ChevronDown className="w-3.5 h-3.5 shrink-0 text-zinc-400" strokeWidth={2} />
        </motion.div>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="flex flex-col gap-0.5 pl-3 pt-0.5">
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
                      transition-all duration-200
                      ${isActive
                        ? 'bg-orange-500/10 text-orange-600 dark:text-orange-400'
                        : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 hover:text-zinc-900 dark:hover:text-zinc-100'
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
          </motion.div>
        )}
      </AnimatePresence>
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
  ]

  const renderNav = (isMobile = false) => {
    const isCollapsed = collapsed && !isMobile
    return (
      <div className="flex flex-col h-full">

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
        <nav className="flex flex-col gap-0.5 px-2 py-1 flex-1 overflow-y-auto">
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

              {isAdmin && (
                <div className="mx-1 my-1.5 border-t border-zinc-200/60 dark:border-zinc-800/60" />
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

        {/* Footer */}
        <div>
          <div className="mx-3 mb-1 border-t border-zinc-200/60 dark:border-zinc-800/60" />
          <div className={`px-2 py-3 space-y-0.5 ${isCollapsed ? 'flex flex-col items-center' : ''}`}>
            {isOnAdminPage && (
              <button
                onClick={() => router.push('/chat')}
                className={`
                  group relative flex items-center
                  px-3 py-2 rounded-xl w-full
                  text-[13px] font-medium
                  text-zinc-500 dark:text-zinc-400
                  hover:text-zinc-900 dark:hover:text-zinc-100
                  hover:bg-zinc-100 dark:hover:bg-zinc-800/80
                  transition-all duration-200
                  ${isCollapsed ? 'justify-center px-2' : 'gap-2.5'}
                `}
                title={t('backToApp') || 'Back to App'}
              >
                <ArrowLeft className="w-[17px] h-[17px] shrink-0" strokeWidth={1.8} />
                {!isCollapsed && <span>{t('backToApp') || 'Back to App'}</span>}
                {isCollapsed && <Tooltip label={t('backToApp') || 'Back to App'} />}
              </button>
            )}
            <button
              onClick={handleLogout}
              className={`
                group relative flex items-center
                px-3 py-2 rounded-xl w-full
                text-[13px] font-medium
                text-zinc-500 dark:text-zinc-400
                hover:text-red-600 dark:hover:text-red-400
                hover:bg-red-50 dark:hover:bg-red-500/10
                transition-all duration-200
                ${isCollapsed ? 'justify-center px-2' : 'gap-2.5'}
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
          bg-[#F7F7F5] dark:bg-[#18181C]
          border-r border-zinc-200/60 dark:border-zinc-800/50
          shrink-0
          transition-[width] duration-200 ease-in-out
          ${collapsed ? 'w-[56px]' : 'w-[220px]'}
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
