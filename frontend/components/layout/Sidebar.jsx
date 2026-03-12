'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useChat } from '@/lib/ChatContext'
import {
  Brain, ChartColumn, FileText, MessageSquare,
  SquarePen, Settings, Shield, LogOut, PanelLeftClose, PanelLeftOpen,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { LomexAILogo } from '@/Icons/Icons'
import Cookies from 'js-cookie'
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
          ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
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

export default function Sidebar({ collapsed, onToggle, mobileOpen, onMobileClose }) {
  const pathname = usePathname()
  const router = useRouter()
  const { t } = useTranslation()
  const { startNewChat } = useChat()
  const [logoutUser] = useLogoutUserMutation()
  const accessToken = Cookies.get('access_token')
  const isAdminCookie = Cookies.get('is_admin')

  const { data: user } = useGetMeQuery(undefined, { skip: !accessToken })

  const isOnChatPage = pathname === '/chat'
  const isAdmin = isAdminCookie === 'true' || user?.is_superuser === true || user?.admin === true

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
      router.push('/login')
    }
  }

  const navItems = [
    { href: '/chat', icon: SquarePen, label: t('newChat'), onClick: handleNewChat },
    { href: '/chat/history', icon: MessageSquare, label: t('chatHistory') },
    { href: '/documents', icon: FileText, label: t('documents') },
    { href: '/memory', icon: Brain, label: t('memory') },
    { href: '/usage', icon: ChartColumn, label: t('usage') },
    { href: '/settings', icon: Settings, label: t('settings') },
  ]

  const content = (
    <div className="flex flex-col h-full">

      {/* Header */}
      <div className={`
        flex items-center h-14 px-3 shrink-0
        ${collapsed ? 'justify-center' : 'justify-between'}
      `}>
        {!collapsed && (
          <div className="flex items-center gap-2.5 min-w-0">
            <LomexAILogo />
            <span className="font-semibold text-[15px] tracking-tight text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
              LomexAI
            </span>
          </div>
        )}

        <button
          onClick={onToggle}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={`
            group relative flex items-center justify-center
            w-8 h-8 rounded-xl shrink-0
            text-zinc-400 dark:text-zinc-500
            hover:text-zinc-700 dark:hover:text-zinc-300
            hover:bg-zinc-100 dark:hover:bg-zinc-800
            transition-all duration-150
          `}
        >
          {collapsed
            ? <PanelLeftOpen className="w-[17px] h-[17px]" strokeWidth={1.8} />
            : <PanelLeftClose className="w-[17px] h-[17px]" strokeWidth={1.8} />
          }
          {collapsed && <Tooltip label="Expand sidebar" />}
        </button>
      </div>

      {/* Nav Items */}
      <nav className={`flex flex-col gap-0.5 px-2 py-1 ${collapsed ? 'items-center' : ''}`}>
        {navItems.map(item => (
          <NavItem
            key={item.href}
            href={item.href}
            icon={item.icon}
            label={item.label}
            active={pathname === item.href}
            collapsed={collapsed}
            onClick={handleNavClick}
            onClickOverride={item.onClick}
          />
        ))}
      </nav>

      <div className="flex-1" />

      {/* Admin Link */}
      {isAdmin && (
        <>
          <div className="mx-3 mb-1 border-t border-zinc-200/60 dark:border-zinc-800/60" />
          <div className={`px-2 pb-1 ${collapsed ? 'flex justify-center' : ''}`}>
            <Link
              href="/control-tower"
              onClick={handleNavClick}
              className={`
                group relative flex items-center gap-3 w-full
                px-3 py-2 rounded-xl
                text-[13.5px] font-medium select-none
                transition-all duration-150
                ${pathname === '/control-tower'
                  ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                  : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100'
                }
                ${collapsed ? 'justify-center px-2 w-auto' : ''}
              `}
            >
              <Shield className="w-[17px] h-[17px] shrink-0" strokeWidth={pathname === '/control-tower' ? 2.2 : 1.7} />
              {!collapsed && <span>{t('admin')}</span>}
              {collapsed && <Tooltip label={t('admin')} />}
            </Link>
          </div>
        </>
      )}

      <div className="mx-3 mb-1 border-t border-zinc-200/60 dark:border-zinc-800/60" />
      <div className={`px-2 py-3 ${collapsed ? 'flex justify-center' : ''}`}>
        <button
          onClick={handleLogout}
          className={`
      group relative flex items-center justify-center
      p-2 rounded-xl
      text-zinc-400 dark:text-zinc-500
      hover:text-zinc-700 dark:hover:text-zinc-300
      hover:bg-zinc-100 dark:hover:bg-zinc-800
      transition-all duration-150
      ${!collapsed ? 'w-full' : ''}
    `}
          title={t('logout') || 'Logout'}
        >
          <LogOut className="w-[17px] h-[17px]" strokeWidth={1.8} />
          {!collapsed && (
            <span className="ml-2 text-[13px] font-medium">{t('logout') || 'Logout'}</span>
          )}
          {collapsed && <Tooltip label={t('logout') || 'Logout'} />}
        </button>
      </div>
    </div>
  )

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
        {content}
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={onMobileClose}
          />
          <aside className="absolute left-0 top-0 h-full w-[220px] bg-[#F5F5F3] dark:bg-[#1A1A20] shadow-2xl flex flex-col">
            {content}
          </aside>
        </div>
      )}
    </>
  )
}