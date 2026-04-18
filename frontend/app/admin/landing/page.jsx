'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Save, CheckCircle, AlertCircle, RefreshCw,
  Sparkles, BarChart3, Layers, MessageSquare,
  HelpCircle, LayoutTemplate, Users, FileText,
  Shield, Globe, ExternalLink,
} from 'lucide-react'
import { API_BASE_URL } from '@/lib/ApiSlice'

// ---------------------------------------------------------------------------
// Section definitions
// ---------------------------------------------------------------------------
const SECTIONS = [
  {
    id: 'hero', label: 'Hero', icon: Sparkles, color: 'orange',
    previewPath: '/#hero',
    description: 'Headline, subheadline, feature bullets, CTA button',
    fields: [
      { key: 'headline',       label: 'Headline',            type: 'text' },
      { key: 'subheadline',    label: 'Subheadline',         type: 'textarea' },
      { key: 'cta_button',     label: 'CTA Button',          type: 'text' },
      { key: 'feature1_title', label: 'Feature 1 Title',     type: 'text' },
      { key: 'feature1_desc',  label: 'Feature 1 Desc',      type: 'text' },
      { key: 'feature2_title', label: 'Feature 2 Title',     type: 'text' },
      { key: 'feature2_desc',  label: 'Feature 2 Desc',      type: 'text' },
      { key: 'feature3_title', label: 'Feature 3 Title',     type: 'text' },
      { key: 'feature3_desc',  label: 'Feature 3 Desc',      type: 'text' },
      { key: 'feature4_title', label: 'Feature 4 Title',     type: 'text' },
      { key: 'feature4_desc',  label: 'Feature 4 Desc',      type: 'text' },
    ],
  },
  {
    id: 'feature1', label: 'Stats', icon: BarChart3, color: 'blue',
    previewPath: '/#feature1',
    description: 'Three statistics cards (3x, 85%, 24/7)',
    fields: [
      { key: 'headline',    label: 'Headline',    type: 'text' },
      { key: 'description', label: 'Description', type: 'textarea' },
      { key: 'stat1_value', label: 'Stat 1 Value',type: 'text' },
      { key: 'stat1_label', label: 'Stat 1 Label',type: 'text' },
      { key: 'stat2_value', label: 'Stat 2 Value',type: 'text' },
      { key: 'stat2_label', label: 'Stat 2 Label',type: 'text' },
      { key: 'stat3_value', label: 'Stat 3 Value',type: 'text' },
      { key: 'stat3_label', label: 'Stat 3 Label',type: 'text' },
      { key: 'footnote',    label: 'Footnote',    type: 'text' },
    ],
  },
  {
    id: 'feature3', label: 'Features', icon: Layers, color: 'purple',
    previewPath: '/#feature3',
    description: 'Tabs — AI Chat, Documents, Team Memory, Voice',
    fields: [
      { key: 'headline',           label: 'Headline',         type: 'text' },
      { key: 'description',        label: 'Description',      type: 'textarea' },
      { key: 'tab1_title',         label: 'Tab 1 Title',      type: 'text' },
      { key: 'tab1_desc',          label: 'Tab 1 Desc',       type: 'text' },
      { key: 'tab1_content_title', label: 'Tab 1 Content H',  type: 'text' },
      { key: 'tab1_content_desc',  label: 'Tab 1 Content',    type: 'textarea' },
      { key: 'tab2_title',         label: 'Tab 2 Title',      type: 'text' },
      { key: 'tab2_desc',          label: 'Tab 2 Desc',       type: 'text' },
      { key: 'tab2_content_title', label: 'Tab 2 Content H',  type: 'text' },
      { key: 'tab2_content_desc',  label: 'Tab 2 Content',    type: 'textarea' },
      { key: 'tab3_title',         label: 'Tab 3 Title',      type: 'text' },
      { key: 'tab3_desc',          label: 'Tab 3 Desc',       type: 'text' },
      { key: 'tab3_content_title', label: 'Tab 3 Content H',  type: 'text' },
      { key: 'tab3_content_desc',  label: 'Tab 3 Content',    type: 'textarea' },
      { key: 'tab4_title',         label: 'Tab 4 Title',      type: 'text' },
      { key: 'tab4_desc',          label: 'Tab 4 Desc',       type: 'text' },
      { key: 'tab4_content_title', label: 'Tab 4 Content H',  type: 'text' },
      { key: 'tab4_content_desc',  label: 'Tab 4 Content',    type: 'textarea' },
    ],
  },
  {
    id: 'testimonials', label: 'Testimonials', icon: MessageSquare, color: 'green',
    previewPath: '/#testimonials',
    description: 'Customer testimonial carousel — 5 entries',
    fields: [
      { key: 'headline',    label: 'Headline',    type: 'text' },
      { key: 'description', label: 'Description', type: 'textarea' },
      { key: 'cta_button',  label: 'CTA Button',  type: 'text' },
      ...Array.from({ length: 5 }, (_, i) => [
        { key: `t${i+1}_quote`,   label: `#${i+1} Quote`,   type: 'textarea' },
        { key: `t${i+1}_author`,  label: `#${i+1} Author`,  type: 'text' },
        { key: `t${i+1}_company`, label: `#${i+1} Company`, type: 'text' },
      ]).flat(),
    ],
  },
  {
    id: 'faq_widget', label: 'FAQ', icon: HelpCircle, color: 'yellow',
    previewPath: '/#faq',
    description: 'FAQ accordion on the homepage — 9 Q&As',
    fields: [
      { key: 'headline', label: 'Headline', type: 'text' },
      ...Array.from({ length: 9 }, (_, i) => [
        { key: `q${i+1}`, label: `Q${i+1}`, type: 'text' },
        { key: `a${i+1}`, label: `A${i+1}`, type: 'textarea' },
      ]).flat(),
    ],
  },
  {
    id: 'footer', label: 'Footer', icon: LayoutTemplate, color: 'zinc',
    previewPath: '/',
    description: 'CTA headline, subtext, button, copyright',
    fields: [
      { key: 'cta_headline', label: 'CTA Headline',   type: 'text' },
      { key: 'cta_subtext',  label: 'CTA Subtext',    type: 'text' },
      { key: 'cta_button',   label: 'CTA Button',     type: 'text' },
      { key: 'copyright',    label: 'Copyright',      type: 'text' },
    ],
  },
  {
    id: 'about', label: 'About', icon: Users, color: 'indigo',
    previewPath: '/about',
    description: 'About page — title, paragraphs, team section',
    fields: [
      { key: 'label',            label: 'Badge Label',     type: 'text' },
      { key: 'title',            label: 'Main Title',      type: 'textarea' },
      { key: 'paragraph1',       label: 'Paragraph 1',     type: 'textarea' },
      { key: 'section_headline', label: 'Section Heading', type: 'textarea' },
      { key: 'paragraph2',       label: 'Paragraph 2',     type: 'textarea' },
      { key: 'paragraph3',       label: 'Paragraph 3',     type: 'textarea' },
      { key: 'team_headline',    label: 'Team Heading',    type: 'textarea' },
      { key: 'paragraph4',       label: 'Paragraph 4',     type: 'textarea' },
      { key: 'open_roles_button',label: 'Open Roles Btn',  type: 'text' },
    ],
  },
  {
    id: 'terms', label: 'Terms', icon: FileText, color: 'rose',
    previewPath: '/terms',
    description: 'Terms & Conditions page',
    fields: [
      { key: 'title',   label: 'Page Title',   type: 'text' },
      { key: 'updated', label: 'Last Updated', type: 'text' },
      { key: 'content', label: 'Content',      type: 'richtext' },
    ],
  },
  {
    id: 'privacy', label: 'Privacy', icon: Shield, color: 'teal',
    previewPath: '/privacy',
    description: 'Privacy Policy page',
    fields: [
      { key: 'title',   label: 'Page Title',   type: 'text' },
      { key: 'updated', label: 'Last Updated', type: 'text' },
      { key: 'content', label: 'Content',      type: 'richtext' },
    ],
  },
]

const COLORS = {
  orange: { pill: 'bg-orange-100 dark:bg-orange-950/30 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-800/50', icon: 'text-orange-500', header: 'bg-orange-50 dark:bg-orange-950/20 border-orange-200 dark:border-orange-800/40' },
  blue:   { pill: 'bg-blue-100 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800/50',   icon: 'text-blue-500',   header: 'bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800/40' },
  purple: { pill: 'bg-purple-100 dark:bg-purple-950/30 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800/50', icon: 'text-purple-500', header: 'bg-purple-50 dark:bg-purple-950/20 border-purple-200 dark:border-purple-800/40' },
  green:  { pill: 'bg-emerald-100 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50', icon: 'text-emerald-500', header: 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/40' },
  yellow: { pill: 'bg-amber-100 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/50', icon: 'text-amber-500', header: 'bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/40' },
  zinc:   { pill: 'bg-zinc-100 dark:bg-zinc-800/50 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700', icon: 'text-zinc-500', header: 'bg-zinc-50 dark:bg-zinc-900/50 border-zinc-200 dark:border-zinc-700' },
  indigo: { pill: 'bg-indigo-100 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/50', icon: 'text-indigo-500', header: 'bg-indigo-50 dark:bg-indigo-950/20 border-indigo-200 dark:border-indigo-800/40' },
  rose:   { pill: 'bg-rose-100 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/50',   icon: 'text-rose-500',   header: 'bg-rose-50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800/40' },
  teal:   { pill: 'bg-teal-100 dark:bg-teal-950/30 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800/50',   icon: 'text-teal-500',   header: 'bg-teal-50 dark:bg-teal-950/20 border-teal-200 dark:border-teal-800/40' },
}

function getAuthHeader() {
  if (typeof document === 'undefined') return {}
  const match = document.cookie.match(/(?:^|;\s*)access_token=([^;]*)/)
  return match ? { Authorization: `Bearer ${decodeURIComponent(match[1])}` } : {}
}

// Single bilingual field row
function FieldRow({ label, type, enValue, svValue, onChangeEn, onChangeSv, isEmpty }) {
  const isLong = type === 'textarea' || type === 'richtext'
  const rows   = type === 'richtext' ? 10 : 3

  const inputCls = 'w-full text-sm bg-transparent text-zinc-900 dark:text-zinc-100 placeholder-zinc-300 dark:placeholder-zinc-600 focus:outline-none leading-relaxed'

  return (
    <div className={`rounded-lg border overflow-hidden ${isEmpty ? 'border-amber-300 dark:border-amber-700/50' : 'border-zinc-200 dark:border-zinc-800'}`}>
      {/* Field label */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-zinc-50 dark:bg-zinc-900/60 border-b border-zinc-200 dark:border-zinc-800">
        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">{label}</span>
        {isEmpty && <span className="text-[9px] font-semibold text-amber-500 bg-amber-50 dark:bg-amber-950/40 px-1.5 py-0.5 rounded-full border border-amber-200 dark:border-amber-800">empty</span>}
      </div>
      {/* EN / SV side by side */}
      <div className="grid grid-cols-2 divide-x divide-zinc-200 dark:divide-zinc-800">
        <div className="p-2.5">
          <span className="text-[9px] font-bold text-blue-500 uppercase tracking-widest block mb-1">EN</span>
          {isLong
            ? <textarea rows={rows} value={enValue} onChange={e => onChangeEn(e.target.value)} className={inputCls} placeholder="English…" />
            : <input type="text" value={enValue} onChange={e => onChangeEn(e.target.value)} className={inputCls} placeholder="English…" />
          }
        </div>
        <div className="p-2.5">
          <span className="text-[9px] font-bold text-yellow-500 uppercase tracking-widest block mb-1">SV</span>
          {isLong
            ? <textarea rows={rows} value={svValue} onChange={e => onChangeSv(e.target.value)} className={inputCls} placeholder="Svenska…" />
            : <input type="text" value={svValue} onChange={e => onChangeSv(e.target.value)} className={inputCls} placeholder="Svenska…" />
          }
        </div>
      </div>
    </div>
  )
}

export default function LandingCMSPage() {
  const [data,          setData]          = useState({})
  const [loading,       setLoading]       = useState(true)
  const [activeId,      setActiveId]      = useState('hero')
  const [sectionStatus, setSectionStatus] = useState({})

  const fetchContent = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`${API_BASE_URL.replace('/v1', '')}/v1/cms/content`)
      if (res.ok) { const j = await res.json(); setData(j.content || {}) }
    } catch {/* keep state */}
    finally { setLoading(false) }
  }, [])

  useEffect(() => { fetchContent() }, [fetchContent])

  const handleChange = (section, key, lang, val) =>
    setData(p => ({ ...p, [section]: { ...p[section], [key]: { ...p[section]?.[key], [lang]: val } } }))

  const handleSave = async (sectionId) => {
    setSectionStatus(p => ({ ...p, [sectionId]: 'saving' }))
    const sec = SECTIONS.find(s => s.id === sectionId)
    if (!sec) return
    const items = sec.fields.map(f => ({
      section: sectionId, key: f.key,
      en: data?.[sectionId]?.[f.key]?.en ?? '',
      sv: data?.[sectionId]?.[f.key]?.sv ?? '',
    }))
    try {
      const res = await fetch(`${API_BASE_URL.replace('/v1', '')}/v1/cms/content/bulk`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({ items }),
      })
      const next = res.ok ? 'saved' : 'error'
      setSectionStatus(p => ({ ...p, [sectionId]: next }))
      if (res.ok) setTimeout(() => setSectionStatus(p => ({ ...p, [sectionId]: '' })), 3000)
    } catch {
      setSectionStatus(p => ({ ...p, [sectionId]: 'error' }))
    }
  }

  const active = SECTIONS.find(s => s.id === activeId)
  const c      = active ? COLORS[active.color] : COLORS.zinc

  const emptyCount = (id) => {
    const sec = SECTIONS.find(s => s.id === id)
    if (!sec || loading) return 0
    return sec.fields.filter(f => !data?.[id]?.[f.key]?.en).length
  }

  const status = sectionStatus[activeId]

  return (
    <div className="flex flex-col h-full min-h-0">

      {/* ── Top bar ─────────────────────────────────────── */}
      <div className="px-4 pt-4 pb-3 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shrink-0">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 leading-tight">Landing Page CMS</h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 hidden sm:block">Edit landing content in EN &amp; SV. Changes go live after saving.</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a href="/" target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors">
              <ExternalLink className="w-3 h-3" /><span className="hidden sm:inline">Preview</span>
            </a>
            <button onClick={fetchContent}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors">
              <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </div>

        {/* ── Section tabs (horizontal scroll on mobile) ── */}
        <div className="flex gap-1.5 mt-3 overflow-x-auto pb-0.5 scrollbar-hide">
          {SECTIONS.map(s => {
            const Icon    = s.icon
            const isActive = s.id === activeId
            const empty   = emptyCount(s.id)
            const col     = COLORS[s.color]
            return (
              <button
                key={s.id}
                onClick={() => setActiveId(s.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap transition-all shrink-0
                  ${isActive ? col.pill : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 hover:border-zinc-300 dark:hover:border-zinc-700'}`}
              >
                <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? '' : 'text-zinc-400'}`} strokeWidth={1.8} />
                {s.label}
                {empty > 0 && !loading && (
                  <span className="ml-0.5 text-[9px] font-bold bg-amber-400/20 text-amber-600 dark:text-amber-400 px-1 rounded-full">{empty}</span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* ── Editor area ──────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          {active && (
            <motion.div
              key={activeId}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.15 }}
              className="p-4 max-w-4xl"
            >
              {/* Section header */}
              <div className={`flex flex-wrap items-start justify-between gap-3 p-3 rounded-xl border mb-4 ${c.header}`}>
                <div className="flex items-center gap-2.5 min-w-0">
                  <active.icon className={`w-5 h-5 shrink-0 ${c.icon}`} strokeWidth={1.8} />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 leading-tight">{active.label}</p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">{active.description}</p>
                  </div>
                  <a href={active.previewPath} target="_blank" rel="noopener noreferrer"
                    className={`flex items-center gap-1 text-[11px] font-medium ${c.icon} hover:underline shrink-0`}>
                    <ExternalLink className="w-3 h-3" /> View
                  </a>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {status === 'saved' && (
                    <span className="flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      <CheckCircle className="w-3.5 h-3.5" /> Saved
                    </span>
                  )}
                  {status === 'error' && (
                    <span className="flex items-center gap-1 text-xs font-medium text-red-500">
                      <AlertCircle className="w-3.5 h-3.5" /> Error
                    </span>
                  )}
                  <button
                    onClick={() => handleSave(activeId)}
                    disabled={loading || status === 'saving'}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white text-xs font-semibold transition-colors"
                  >
                    {status === 'saving' ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    Save
                  </button>
                </div>
              </div>

              {/* EN / SV column headers */}
              <div className="grid grid-cols-2 px-1 mb-2">
                <div className="flex items-center gap-1">
                  <Globe className="w-3 h-3 text-blue-500" />
                  <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">English</span>
                </div>
                <div className="flex items-center gap-1 pl-3">
                  <Globe className="w-3 h-3 text-yellow-500" />
                  <span className="text-[10px] font-bold text-yellow-600 dark:text-yellow-400 uppercase tracking-wider">Svenska</span>
                </div>
              </div>

              {/* Fields */}
              {loading ? (
                <div className="space-y-2">
                  {[1,2,3,4].map(i => (
                    <div key={i} className="h-12 rounded-lg bg-zinc-100 dark:bg-zinc-800/40 animate-pulse" />
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {active.fields.map(field => {
                    const en = data?.[activeId]?.[field.key]?.en ?? ''
                    const sv = data?.[activeId]?.[field.key]?.sv ?? ''
                    return (
                      <FieldRow
                        key={field.key}
                        label={field.label}
                        type={field.type}
                        enValue={en}
                        svValue={sv}
                        isEmpty={!en && !sv}
                        onChangeEn={v => handleChange(activeId, field.key, 'en', v)}
                        onChangeSv={v => handleChange(activeId, field.key, 'sv', v)}
                      />
                    )
                  })}
                </div>
              )}

              {/* Bottom save */}
              {!loading && (
                <div className="flex items-center justify-between mt-4 pt-3 border-t border-zinc-200 dark:border-zinc-800">
                  <span className="text-[11px] text-zinc-400">{active.fields.length} fields</span>
                  <button
                    onClick={() => handleSave(activeId)}
                    disabled={status === 'saving'}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white text-xs font-semibold transition-colors"
                  >
                    {status === 'saving' ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    Save {active.label}
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
