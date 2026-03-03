'use client'
// app/settings/page.js

import { useState } from 'react'
import AppShell from '@/components/layout/AppShell'
import ApiKeyCard from '@/components/settings/ApiKeyCard'
import Toggle from '@/components/ui/Toggle'
import { mockApiKeys } from '@/lib/mockData'
import { useI18n } from '@/lib/i18n'
import { KeyRound, Bell, ShieldCheck, Globe, Check } from 'lucide-react'

/* ─── Section card ─── */
function SectionCard({ icon: Icon, title, children }) {
  return (
    <div className="bg-white border border-zinc-200 rounded-xl p-5 md:p-6 mb-4">
      <div className="flex items-center gap-2.5 mb-5">
        <Icon className="w-4 h-4 text-zinc-400 flex-shrink-0" strokeWidth={1.8} />
        <h2 className="text-[14px] font-semibold text-zinc-900">{title}</h2>
      </div>
      {children}
    </div>
  )
}

/* ─── Info row ─── */
function InfoRow({ label, value }) {
  return (
    <div className="flex items-start justify-between py-3 border-b border-zinc-100 last:border-0 gap-4">
      <span className="text-[13px] text-zinc-500 flex-shrink-0">{label}</span>
      <span className="text-[13px] text-zinc-800 font-medium text-right">{value}</span>
    </div>
  )
}

/* ─── Toggle row ─── */
function ToggleRow({ label, enabled, onChange }) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-zinc-100 last:border-0 gap-4">
      <span className="text-[13px] text-zinc-700">{label}</span>
      <Toggle enabled={enabled} onChange={onChange} />
    </div>
  )
}

const LANGUAGES = [
  { code: 'en', label: 'English', flag: '🇬🇧' },
  { code: 'sv', label: 'Svenska', flag: '🇸🇪' },
]

export default function SettingsPage() {
  const { t, lang, setLang } = useI18n()
  const [notifs, setNotifs] = useState({
    usageAlerts:    true,
    docUpdates:     true,
    securityNotifs: true,
  })
  const toggle = (key) => setNotifs((prev) => ({ ...prev, [key]: !prev[key] }))

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto px-4 md:px-8 py-7 md:py-10">

        <h1 className="text-[22px] font-bold text-zinc-900 tracking-tight mb-7">
          {t.settingsTitle}
        </h1>

        {/* ── Language ── */}
        <SectionCard icon={Globe} title={t.language}>
          <p className="text-[13px] text-zinc-400 mb-3">{t.languageHint}</p>
          <div className="flex gap-2">
            {LANGUAGES.map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => setLang(l.code)}
                className={`
                  flex items-center gap-2 px-4 py-2 rounded-lg border
                  text-[13px] font-medium transition-all duration-150
                  ${lang === l.code
                    ? 'border-zinc-900 bg-zinc-900 text-white'
                    : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50'
                  }
                `}
              >
                <span>{l.flag}</span>
                {l.label}
                {lang === l.code && (
                  <Check className="w-3.5 h-3.5 text-white" strokeWidth={2.5} />
                )}
              </button>
            ))}
          </div>
        </SectionCard>

        {/* ── API Keys ── */}
        <SectionCard icon={KeyRound} title={t.apiKeys}>
          <ApiKeyCard
            label={t.productionKey}
            maskedValue={mockApiKeys.production.masked}
            fullValue={mockApiKeys.production.full}
          />
          <ApiKeyCard
            label={t.stagingKey}
            maskedValue={mockApiKeys.staging.masked}
            fullValue={mockApiKeys.staging.full}
          />
        </SectionCard>

        <SectionCard icon={Bell} title={t.notifications}>
          <ToggleRow label={t.usageAlerts}    enabled={notifs.usageAlerts}    onChange={() => toggle('usageAlerts')}    />
          <ToggleRow label={t.docUpdates}     enabled={notifs.docUpdates}     onChange={() => toggle('docUpdates')}     />
          <ToggleRow label={t.securityNotifs} enabled={notifs.securityNotifs} onChange={() => toggle('securityNotifs')} />
        </SectionCard>

        {/* ── Security ── */}
        <SectionCard icon={ShieldCheck} title={t.securityCompliance}>
          <InfoRow label={t.dataResidency} value="Sweden (Azure Sweden Central)" />
          <InfoRow label={t.encryption}    value="AES-256 at rest, TLS 1.3 in transit" />
          <InfoRow label={t.gdprStatus}    value={t.compliant} />
          <InfoRow label={t.dataTraining}  value={t.neverUsed} />
        </SectionCard>

      </div>
    </AppShell>
  )
}