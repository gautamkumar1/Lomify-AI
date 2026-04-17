'use client'

import { useState, useContext } from 'react'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'
import AppShell from '@/components/layout/AppShell'
import ApiKeyCard from '@/components/settings/ApiKeyCard'
import { mockApiKeys } from '@/lib/mockData'
import {
  User, Palette, ShieldCheck, KeyRound,
  Moon, Sun, Mail, Building2, Calendar, GitBranch,
  BadgeCheck, Crown, Check, AlertTriangle, LogOut,
} from 'lucide-react'
import Cookies from 'js-cookie'
import { ThemeContext } from '@/context/themeContext'
import { PageWrapper, itemVariants } from '@/components/ui/page-wrapper'
import { useGetMeQuery, useLogoutUserMutation, useUpdateOtpPreferenceMutation } from '@/lib/ApiSlice'
import { useRouter } from 'next/navigation'

/* ── helpers ─────────────────────────────────────────── */
function initials(email = '', name = '') {
  if (name) {
    const parts = name.trim().split(/\s+/)
    return parts.length >= 2
      ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
      : parts[0].slice(0, 2).toUpperCase()
  }
  return (email.split('@')[0] || '?').slice(0, 2).toUpperCase()
}

function formatDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-SE', { year: 'numeric', month: 'long', day: 'numeric' })
}

/* ── shared atoms ────────────────────────────────────── */
function SectionCard({ children, className = '' }) {
  return (
    <div className={`bg-white dark:bg-zinc-900/50 border border-zinc-200/80 dark:border-zinc-800/60 rounded-xl shadow-sm ${className}`}>
      {children}
    </div>
  )
}

function SectionHeader({ title, description }) {
  return (
    <div className="px-5 pt-5 pb-4 border-b border-zinc-100 dark:border-zinc-800/70">
      <h2 className="text-[14px] font-semibold text-zinc-900 dark:text-zinc-100">{title}</h2>
      {description && <p className="text-[12px] text-zinc-400 dark:text-zinc-500 mt-0.5">{description}</p>}
    </div>
  )
}

function InfoRow({ icon: Icon, label, value, mono = false }) {
  return (
    <div className="flex items-center gap-3 px-5 py-3.5 border-b border-zinc-100/80 dark:border-zinc-800/50 last:border-0">
      {Icon && (
        <div className="w-7 h-7 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center shrink-0">
          <Icon className="w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500" strokeWidth={1.8} />
        </div>
      )}
      <span className="text-[12.5px] text-zinc-500 dark:text-zinc-400 shrink-0 w-28">{label}</span>
      <span className={`text-[13px] text-zinc-800 dark:text-zinc-200 font-medium truncate ${mono ? 'font-mono text-[12px]' : ''}`}>
        {value || '—'}
      </span>
    </div>
  )
}

/* ── tabs config ─────────────────────────────────────── */
const TABS = [
  { id: 'profile',       labelKey: 'settingsTabProfile', icon: User },
  { id: 'appearance',    labelKey: 'settingsTabAppearance', icon: Palette },
  // { id: 'notifications', labelKey: 'settingsTabNotifications', icon: Bell },
  { id: 'security',      labelKey: 'settingsTabSecurity', icon: ShieldCheck },
  // { id: 'apikeys',       labelKey: 'settingsTabApiKeys', icon: KeyRound, adminOnly: true },
]

const LANGUAGES = [
  { code: 'en', label: 'English', flag: '🇬🇧' },
  { code: 'sv', label: 'Svenska', flag: '🇸🇪' },
]

/* ── page ────────────────────────────────────────────── */
export default function SettingsPage() {
  const router  = useRouter()
  const { t, i18n } = useTranslation()
  const isAdmin = Cookies.get('is_admin') === 'true'
  const accessToken = Cookies.get('access_token')

  const themeCtx = useContext(ThemeContext)
  const { theme = 'light', toggleTheme = () => {} } = themeCtx || {}

  const { data: user } = useGetMeQuery(undefined, { skip: !accessToken })
  const [logoutUser] = useLogoutUserMutation()
  const [updateOtpPreference, { isLoading: isTogglingOtp }] = useUpdateOtpPreferenceMutation()

  const handleToggle2FA = async () => {
    try {
      await updateOtpPreference({ enabled: !user?.otp_enabled }).unwrap()
    } catch {}
  }

  const [activeTab, setActiveTab] = useState('profile')
  const [lang, setLang] = useState(i18n.language || 'en')
  const handleLogout = async () => {
    try { await logoutUser().unwrap() } catch {}
    Cookies.remove('access_token')
    Cookies.remove('refresh_token')
    Cookies.remove('is_admin')
    try {
      sessionStorage.removeItem('active_conversation_id')
      sessionStorage.removeItem('recent_conversation_ids')
    } catch {}
    router.push('/login')
  }

  const visibleTabs = TABS.filter(tab => !tab.adminOnly || isAdmin)

  const userInitials = initials(user?.email, user?.full_name || user?.name)
  const displayName  = user?.full_name || user?.name || user?.email?.split('@')[0] || t('settingsUserFallback')
  const roleBadge    = user?.is_superuser || user?.admin ? t('settingsRoleAdmin') : t('settingsRoleMember')

  return (
    <AppShell>
      <PageWrapper className="h-full min-h-0 flex flex-col">
        <div className="flex flex-col h-full min-h-0 max-w-5xl mx-auto w-full px-4 md:px-6">

          <div className="shrink-0 pt-7 md:pt-10 pb-4">
            <motion.div variants={itemVariants}>
              <h1 className="text-[22px] font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">
                {t('settingsTitle') || 'Settings'}
              </h1>
              <p className="text-[13px] text-zinc-400 dark:text-zinc-500 mt-0.5">
                {t('settingsManageDescription')}
              </p>
            </motion.div>

            <motion.div
              variants={itemVariants}
              className="md:hidden flex gap-1.5 overflow-x-auto pb-1 mt-4 w-full"
            >
              {visibleTabs.map((tab) => {
                const isActive = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`
                      px-3 py-1.5 rounded-lg text-[12px] font-semibold whitespace-nowrap transition-all
                      ${isActive
                        ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                        : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                      }
                    `}
                  >
                    {t(tab.labelKey)}
                  </button>
                )
              })}
            </motion.div>
          </div>

          <div className="flex-1 min-h-0 flex flex-col md:flex-row gap-6 pb-7 md:pb-10">

            <motion.nav
              variants={itemVariants}
              className="hidden md:flex flex-col gap-0.5 w-48 shrink-0"
            >
              {visibleTabs.map((tab) => {
                const Icon    = tab.icon
                const isActive = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`
                      relative flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left
                      text-[13px] font-medium transition-all duration-150 w-full
                      ${isActive
                        ? 'bg-zinc-100 dark:bg-zinc-800/80 text-zinc-900 dark:text-zinc-100'
                        : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/40 hover:text-zinc-800 dark:hover:text-zinc-200'
                      }
                    `}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="settings-nav-pill"
                        className="absolute inset-0 rounded-xl bg-zinc-100 dark:bg-zinc-800/80"
                        transition={{ type: 'spring', stiffness: 380, damping: 34 }}
                      />
                    )}
                    <Icon className="w-4 h-4 shrink-0 relative z-10" strokeWidth={isActive ? 2 : 1.7} />
                    <span className="relative z-10">{t(tab.labelKey)}</span>
                  </button>
                )
              })}
            </motion.nav>

            <motion.div variants={itemVariants} className="flex-1 min-h-0 min-w-0 overflow-y-auto">
              <AnimatePresence mode="wait">

                {/* ── Profile ── */}
                {activeTab === 'profile' && (
                  <motion.div
                    key="profile"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-4"
                  >
                    {/* Avatar card */}
                    <SectionCard>
                      <div className="px-5 py-5 flex items-center gap-4">
                        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center text-white text-[18px] font-bold shrink-0 shadow-sm">
                          {userInitials}
                        </div>
                        <div className="min-w-0">
                          <p className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                            {displayName}
                          </p>
                          <p className="text-[12.5px] text-zinc-400 dark:text-zinc-500 truncate mt-0.5">
                            {user?.email || '—'}
                          </p>
                          <span className={`
                            inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-md text-[10.5px] font-semibold border
                            ${roleBadge === 'Admin'
                              ? 'bg-orange-50 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400 border-orange-200 dark:border-orange-800/50'
                              : 'bg-sky-50 dark:bg-sky-950/30 text-sky-600 dark:text-sky-400 border-sky-200 dark:border-sky-800/50'
                            }
                          `}>
                            {roleBadge === 'Admin'
                              ? <Crown className="w-2.5 h-2.5" strokeWidth={2} />
                              : <BadgeCheck className="w-2.5 h-2.5" strokeWidth={2} />
                            }
                            {roleBadge}
                          </span>
                        </div>
                      </div>
                    </SectionCard>

                    {/* Account details */}
                    <SectionCard>
                      <SectionHeader
                        title={t('settingsAccountDetailsTitle')}
                        description={t('settingsAccountDetailsDescription')}
                      />
                      <InfoRow icon={Mail}       label={t('email_address')} value={user?.email} />
                      <InfoRow icon={Building2}  label={t('tenant')} value={user?.tenant_name ?? '—'} />
                      <InfoRow icon={GitBranch}  label={t('branch')} value={user?.branch_name ?? '—'} />
                      <InfoRow icon={BadgeCheck} label={t('settingsRoleLabel')} value={roleBadge} />
                      <InfoRow icon={Calendar}   label={t('settingsMemberSince')} value={formatDate(user?.created_at)} />
                    </SectionCard>

                    {/* Session / danger */}
                    <SectionCard>
                      <SectionHeader
                        title={t('settingsSessionTitle')}
                        description={t('settingsSessionDescription')}
                      />
                      <div className="px-5 py-4 flex items-center justify-between gap-4">
                        <div>
                          <p className="text-[13px] font-medium text-zinc-800 dark:text-zinc-200">
                            {t('settingsSignOutTitle')}
                          </p>
                          <p className="text-[11.5px] text-zinc-400 dark:text-zinc-500 mt-0.5">
                            {t('settingsSignOutDescription')}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="
                            flex items-center gap-1.5 px-3.5 py-2 rounded-xl
                            text-[12.5px] font-semibold text-red-600 dark:text-red-400
                            border border-red-200 dark:border-red-900/50
                            bg-red-50 dark:bg-red-950/20
                            hover:bg-red-100 dark:hover:bg-red-950/40
                            transition-all duration-150
                          "
                        >
                          <LogOut className="w-3.5 h-3.5" strokeWidth={2} />
                          {t('settingsSignOutButton')}
                        </button>
                      </div>
                    </SectionCard>
                  </motion.div>
                )}

                {/* ── Appearance ── */}
                {activeTab === 'appearance' && (
                  <motion.div
                    key="appearance"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-4"
                  >
                    <SectionCard>
                      <SectionHeader
                        title={t('settingsThemeTitle')}
                        description={t('settingsThemeDescription')}
                      />
                      {/* Theme picker pills */}
                      <div className="px-5 py-4 flex gap-3">
                        {[
                          { value: 'light', label: t('settingsThemeLight'), Icon: Sun  },
                          { value: 'dark',  label: t('settingsThemeDark'),  Icon: Moon },
                        ].map(({ value, label, Icon }) => {
                          const active = theme === value
                          return (
                            <button
                              key={value}
                              type="button"
                              onClick={() => !active && toggleTheme()}
                              className={`
                                flex-1 flex flex-col items-center gap-2 py-4 rounded-xl border-2
                                transition-all duration-150
                                ${active
                                  ? 'border-orange-400 bg-orange-50 dark:bg-orange-950/20'
                                  : 'border-zinc-200 dark:border-zinc-700/70 hover:border-zinc-300 dark:hover:border-zinc-600'
                                }
                              `}
                            >
                              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                                active ? 'bg-orange-100 dark:bg-orange-900/30 text-orange-500' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-400'
                              }`}>
                                <Icon className="w-4.5 h-4.5" strokeWidth={1.8} />
                              </div>
                              <span className={`text-[12.5px] font-semibold ${active ? 'text-orange-700 dark:text-orange-300' : 'text-zinc-600 dark:text-zinc-400'}`}>
                                {label}
                              </span>
                              {active && (
                                <span className="w-1.5 h-1.5 rounded-full bg-orange-400" />
                              )}
                            </button>
                          )
                        })}
                      </div>
                    </SectionCard>

                    <SectionCard>
                      <SectionHeader
                        title={t('language')}
                        description={t('settingsLanguageDescription')}
                      />
                      <div className="px-5 py-4 grid grid-cols-2 gap-2">
                        {LANGUAGES.map((l) => {
                          const active = lang === l.code
                          return (
                            <button
                              key={l.code}
                              type="button"
                              onClick={() => { setLang(l.code); i18n.changeLanguage(l.code) }}
                              className={`
                                flex items-center gap-3 px-4 py-3 rounded-xl border-2 text-left
                                transition-all duration-150
                                ${active
                                  ? 'border-orange-400 bg-orange-50 dark:bg-orange-950/20'
                                  : 'border-zinc-200 dark:border-zinc-700/70 hover:border-zinc-300 dark:hover:border-zinc-600'
                                }
                              `}
                            >
                              <span className="text-[18px]">{l.flag}</span>
                              <div className="flex-1 min-w-0">
                                <p className={`text-[13px] font-semibold ${active ? 'text-orange-700 dark:text-orange-300' : 'text-zinc-800 dark:text-zinc-200'}`}>
                                  {l.label}
                                </p>
                              </div>
                              {active && <Check className="w-3.5 h-3.5 text-orange-500 shrink-0" strokeWidth={2.5} />}
                            </button>
                          )
                        })}
                      </div>
                    </SectionCard>
                  </motion.div>
                )}

                {/* Notifications section disabled for now */}

                {/* ── Security ── */}
                {activeTab === 'security' && (
                  <motion.div
                    key="security"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-4"
                  >
                    {/* 2FA toggle */}
                    <SectionCard>
                      <SectionHeader
                        title={t('settings2FATitle') || 'Two-Factor Authentication'}
                        description={t('settings2FADescription') || 'Add an extra layer of security to your account. When enabled, you will receive a one-time code by email each time you sign in.'}
                      />
                      <div className="px-5 py-4 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${user?.otp_enabled ? 'bg-emerald-100 dark:bg-emerald-950/40' : 'bg-zinc-100 dark:bg-zinc-800'}`}>
                            <ShieldCheck className={`w-4 h-4 ${user?.otp_enabled ? 'text-emerald-500' : 'text-zinc-400 dark:text-zinc-500'}`} strokeWidth={1.8} />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[13px] font-medium text-zinc-800 dark:text-zinc-200">
                              {user?.otp_enabled
                                ? (t('settings2FAEnabled') || 'Two-factor authentication is ON')
                                : (t('settings2FADisabled') || 'Two-factor authentication is OFF')}
                            </p>
                            <p className="text-[11.5px] text-zinc-400 dark:text-zinc-500 mt-0.5">
                              {user?.otp_enabled
                                ? (t('settings2FAEnabledHint') || 'You will be asked for a code every time you sign in.')
                                : (t('settings2FADisabledHint') || 'Enable to require a verification code on each sign-in.')}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleToggle2FA}
                          disabled={isTogglingOtp || !user}
                          aria-pressed={!!user?.otp_enabled}
                          className={`
                            relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent
                            transition-colors duration-200 ease-in-out focus:outline-none
                            disabled:opacity-50 disabled:cursor-not-allowed
                            ${user?.otp_enabled ? 'bg-emerald-500' : 'bg-zinc-200 dark:bg-zinc-700'}
                          `}
                        >
                          <span className={`
                            pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-sm
                            ring-0 transition-transform duration-200 ease-in-out
                            ${user?.otp_enabled ? 'translate-x-5' : 'translate-x-0'}
                          `} />
                        </button>
                      </div>
                    </SectionCard>

                    {/* Compliance info */}
                    <SectionCard>
                      <SectionHeader
                        title={t('securityCompliance')}
                        description={t('settingsSecurityDescription')}
                      />
                      <InfoRow icon={ShieldCheck} label={t('dataResidency')} value={t('settingsDataResidencyValue')} />
                      <InfoRow icon={ShieldCheck} label={t('encryption')} value={t('settingsEncryptionValue')} />
                      <InfoRow icon={BadgeCheck} label="GDPR" value={t('compliant')} />
                      <InfoRow icon={AlertTriangle} label={t('dataTraining')} value={t('neverUsed')} />
                    </SectionCard>
                  </motion.div>
                )}

                {/* ── API Keys (admin only) ── */}
                {activeTab === 'apikeys' && isAdmin && (
                  <motion.div
                    key="apikeys"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-4"
                  >
                    <SectionCard>
                      <SectionHeader
                        title={t('settingsApiKeysTitle')}
                        description={t('settingsApiKeysDescription')}
                      />
                      <div className="px-5 py-4 space-y-3">
                        <ApiKeyCard
                          label={t('productionKey') || 'Production key'}
                          maskedValue={mockApiKeys.production.masked}
                          fullValue={mockApiKeys.production.full}
                        />
                        <ApiKeyCard
                          label={t('stagingKey') || 'Staging key'}
                          maskedValue={mockApiKeys.staging.masked}
                          fullValue={mockApiKeys.staging.full}
                        />
                      </div>
                    </SectionCard>

                    <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40 rounded-xl px-4 py-3 flex gap-3">
                      <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" strokeWidth={2} />
                      <p className="text-[12px] text-amber-700 dark:text-amber-300 leading-relaxed">
                        {t('settingsApiKeysWarning')}
                      </p>
                    </div>
                  </motion.div>
                )}

              </AnimatePresence>
            </motion.div>

          </div>
        </div>
      </PageWrapper>
    </AppShell>
  )
}
