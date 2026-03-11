'use client'
// app/settings/page.js

import { useState, useContext } from 'react'
import { useTranslation } from 'react-i18next'
import AppShell from '@/components/layout/AppShell'
import ApiKeyCard from '@/components/settings/ApiKeyCard'
import Toggle from '@/components/ui/Toggle'
import { mockApiKeys } from '@/lib/mockData'
import { KeyRound, Bell, ShieldCheck, Globe, Check, Moon, Sun, ChevronDown } from 'lucide-react'
import ProtectedRoute from '@/components/auth/ProtectedRoute'
import Cookies from 'js-cookie'
import { ThemeContext } from '@/context/themeContext'

function SectionCard({children }) {
  return (
    <div className="bg-[#F6F6F4] dark:bg-[#17171C] border border-zinc-200 dark:border-zinc-700 rounded-xl p-5 md:p-6 mb-4">
      {children}
    </div>
  )
}

function InfoRow({ label, value }) {
  return (
    <div className="flex items-start justify-between py-3 border-b border-zinc-100 dark:border-zinc-700 last:border-0 gap-4">
      <span className="text-[13px] text-zinc-500 dark:text-zinc-400 shrink-0">{label}</span>
      <span className="text-[13px] text-zinc-800 dark:text-zinc-200 font-medium text-right">{value}</span>
    </div>
  )
}

function ToggleRow({ label, enabled, onChange }) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-zinc-100 dark:border-zinc-700 last:border-0 gap-4">
      <span className="text-[13px] text-zinc-700 dark:text-zinc-300">{label}</span>
      <Toggle enabled={enabled} onChange={onChange} />
    </div>
  )
}

const LANGUAGES = [
  { code: 'en', label: 'English', flag: '🇬🇧' },
  { code: 'sv', label: 'Svenska', flag: '🇸🇪' },
]

export default function SettingsPage() {
  const isAdmin = Cookies.get('is_admin') === 'true'
  const { t, i18n } = useTranslation()
  const themeContext = useContext(ThemeContext)
  const { theme = 'light', toggleTheme = () => {} } = themeContext || {}
  const [lang, setLang] = useState(i18n.language || 'en')
  const [notifs, setNotifs] = useState({
    usageAlerts:    true,
    docUpdates:     true,
    securityNotifs: true,
  })
  const toggle = (key) => setNotifs((prev) => ({ ...prev, [key]: !prev[key] }))

  return (
      <AppShell>
        <div className="max-w-2xl mx-auto px-4 md:px-8 py-7 md:py-10">

          <h1 className="text-[22px] font-bold text-zinc-900 dark:text-zinc-100 tracking-tight mb-7">
            {t('settingsTitle')}
          </h1>

<SectionCard>
    <div className="flex items-center justify-between py-3 border-b border-zinc-100 dark:border-zinc-700 gap-4">
    <div className="flex items-center gap-2">
      {theme === 'dark' ? (
        <Moon className="w-4 h-4 text-zinc-400 dark:text-zinc-500" strokeWidth={1.8} />
      ) : (
        <Sun className="w-4 h-4 text-zinc-400 dark:text-zinc-500" strokeWidth={1.8} />
      )}
      <div>
        <span className="text-[13px] text-zinc-700 dark:text-zinc-300">
          {theme === 'dark' ? (t('darkMode') || 'Dark Mode') : (t('lightMode') || 'Light Mode')}
        </span>
        <p className="text-[11px] text-zinc-400 dark:text-zinc-500">
          {t('themeDescription') || 'Switch between light and dark mode'}
        </p>
      </div>
    </div>
    <Toggle enabled={theme === 'dark'} onChange={toggleTheme} />
  </div>
  <div className="flex items-center justify-between py-3 gap-4">
    <div className="flex items-center gap-2">
      <Globe className="w-4 h-4 text-zinc-400 dark:text-zinc-500" strokeWidth={1.8} />
      <div>
        <span className="text-[13px] text-zinc-700 dark:text-zinc-300">
          {t('language') || 'Language'}
        </span>
        <p className="text-[11px] text-zinc-400 dark:text-zinc-500">
          {t('languageHint') || 'Choose your preferred language'}
        </p>
      </div>
    </div>
    <div className="relative">
      <select
        value={lang}
        onChange={(e) => { setLang(e.target.value); i18n.changeLanguage(e.target.value); }}
        title={t('languageHint') || 'Choose your preferred language'}
        className="appearance-none pl-3 pr-8 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-[13px] font-medium cursor-pointer hover:border-zinc-300 dark:hover:border-zinc-600 transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-zinc-300 dark:focus:ring-zinc-600"
      >
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {l.flag} {l.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500" strokeWidth={2} />
    </div>
  </div>

</SectionCard>

          {/* ── Admin-only sections ── */}
          {isAdmin ? (
            <>
              <SectionCard icon={KeyRound} title={t('apiKeys')}>
                <ApiKeyCard
                  label={t('productionKey')}
                  maskedValue={mockApiKeys.production.masked}
                  fullValue={mockApiKeys.production.full}
                />
                <ApiKeyCard
                  label={t('stagingKey')}
                  maskedValue={mockApiKeys.staging.masked}
                  fullValue={mockApiKeys.staging.full}
                />
              </SectionCard>

              <SectionCard icon={Bell} title={t('notifications')}>
                <ToggleRow label={t('usageAlerts')}    enabled={notifs.usageAlerts}    onChange={() => toggle('usageAlerts')}    />
                <ToggleRow label={t('docUpdates')}     enabled={notifs.docUpdates}     onChange={() => toggle('docUpdates')}     />
                <ToggleRow label={t('securityNotifs')} enabled={notifs.securityNotifs} onChange={() => toggle('securityNotifs')} />
              </SectionCard>

              <SectionCard icon={ShieldCheck} title={t('securityCompliance')}>
                <InfoRow label={t('dataResidency')} value="Sweden (Azure Sweden Central)" />
                <InfoRow label={t('encryption')}    value="AES-256 at rest, TLS 1.3 in transit" />
                <InfoRow label={t('gdprStatus')}    value={t('compliant')} />
                <InfoRow label={t('dataTraining')}  value={t('neverUsed')} />
              </SectionCard>
            </>
          ) : (
            <div className="bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700 rounded-xl px-5 py-8 flex flex-col items-center text-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-zinc-700 flex items-center justify-center mb-1">
                <ShieldCheck className="w-4 h-4 text-zinc-400 dark:text-zinc-500" strokeWidth={1.8} />
              </div>
              <p className="text-[13px] font-semibold text-zinc-700 dark:text-zinc-300">Admin access required</p>
              <p className="text-[12px] text-zinc-400 dark:text-zinc-500 max-w-xs">
                API keys, notifications, and security settings are only visible to administrators.
              </p>
            </div>
          )}

        </div>
      </AppShell>
  )
}