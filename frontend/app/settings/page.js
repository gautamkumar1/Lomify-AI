'use client'
// app/settings/page.js

import { useState } from 'react'
import AppShell from '@/components/layout/AppShell'
import ApiKeyCard from '@/components/settings/ApiKeyCard'
import Toggle from '@/components/ui/Toggle'
import { mockApiKeys } from '@/lib/mockData'
import { useI18n, translations } from '@/lib/i18n'

function SectionCard({ icon, title, children }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 md:p-6 mb-4">
      <div className="flex items-center gap-2 mb-5">
        <span className="text-gray-500 flex-shrink-0">{icon}</span>
        <h2 className="font-semibold text-gray-900">{title}</h2>
      </div>
      {children}
    </div>
  )
}

function InfoRow({ label, value }) {
  return (
    <div className="flex items-start justify-between py-3 border-b border-gray-100 last:border-0 gap-4">
      <span className="text-sm text-gray-500 flex-shrink-0">{label}</span>
      <span className="text-sm text-gray-800 font-medium text-right">{value}</span>
    </div>
  )
}

function ToggleRow({ label, enabled, onChange }) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0 gap-4">
      <span className="text-sm text-gray-700">{label}</span>
      <Toggle enabled={enabled} onChange={onChange} />
    </div>
  )
}

const Icons = {
  Key: () => (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <circle cx="5.5" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.3"/>
      <path d="M8.5 8H14M12 8v2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
    </svg>
  ),
  Bell: () => (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M8 2a4 4 0 00-4 4v3l-1.5 2h11L12 9V6a4 4 0 00-4-4z" stroke="currentColor" strokeWidth="1.3"/>
      <path d="M6.5 13.5a1.5 1.5 0 003 0" stroke="currentColor" strokeWidth="1.3"/>
    </svg>
  ),
  Shield: () => (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M8 2L2.5 4.5v4C2.5 11.5 5 13.5 8 14c3-.5 5.5-2.5 5.5-5.5v-4L8 2z" stroke="currentColor" strokeWidth="1.3"/>
    </svg>
  ),
  Globe: () => (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.3"/>
      <path d="M8 2c-2 2-2 8 0 12M8 2c2 2 2 8 0 12M2 8h12" stroke="currentColor" strokeWidth="1.1"/>
    </svg>
  ),
}

const LANGUAGES = [
  { code: 'en', label: 'English', flag: '🇬🇧' },
  { code: 'sv', label: 'Svenska', flag: '🇸🇪' },
]

export default function SettingsPage() {
  const { t, lang, setLang } = useI18n()
  const [notifs, setNotifs] = useState({ usageAlerts: true, docUpdates: true, securityNotifs: true })
  const toggle = (key) => setNotifs((prev) => ({ ...prev, [key]: !prev[key] }))

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto px-4 md:px-8 py-6 md:py-8">
        <h1 className="text-xl md:text-2xl font-semibold text-gray-900 mb-6">{t.settingsTitle}</h1>

        {/* Language */}
        <SectionCard icon={<Icons.Globe />} title={t.language}>
          <div className="py-2">
            <p className="text-sm text-gray-500 mb-3">{t.languageHint}</p>
            <div className="flex gap-2">
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => setLang(l.code)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-medium transition-all ${
                    lang === l.code
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <span>{l.flag}</span>
                  {l.label}
                  {lang === l.code && (
                    <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                      <path d="M2 7l3 3 6-6" stroke="#2563EB" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  )}
                </button>
              ))}
            </div>
          </div>
        </SectionCard>

        {/* API Keys */}
        <SectionCard icon={<Icons.Key />} title={t.apiKeys}>
          <ApiKeyCard label={t.productionKey} maskedValue={mockApiKeys.production.masked} fullValue={mockApiKeys.production.full} />
          <ApiKeyCard label={t.stagingKey} maskedValue={mockApiKeys.staging.masked} fullValue={mockApiKeys.staging.full} />
        </SectionCard>

        {/* Notifications */}
        <SectionCard icon={<Icons.Bell />} title={t.notifications}>
          <ToggleRow label={t.usageAlerts} enabled={notifs.usageAlerts} onChange={() => toggle('usageAlerts')} />
          <ToggleRow label={t.docUpdates} enabled={notifs.docUpdates} onChange={() => toggle('docUpdates')} />
          <ToggleRow label={t.securityNotifs} enabled={notifs.securityNotifs} onChange={() => toggle('securityNotifs')} />
        </SectionCard>

        {/* Security */}
        <SectionCard icon={<Icons.Shield />} title={t.securityCompliance}>
          <InfoRow label={t.dataResidency} value="Sweden (Azure Sweden Central)" />
          <InfoRow label={t.encryption} value="AES-256 at rest, TLS 1.3 in transit" />
          <InfoRow label={t.gdprStatus} value={t.compliant} />
          <InfoRow label={t.dataTraining} value={t.neverUsed} />
        </SectionCard>
      </div>
    </AppShell>
  )
}
