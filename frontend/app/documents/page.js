'use client'
// app/documents/page.js

import { useState, useRef } from 'react'
import AppShell from '@/components/layout/AppShell'
import DocumentTable from '@/components/documents/DocumentTable'
import DocumentUpload from '@/components/documents/DocumentUpload'
import { mockDocuments } from '@/lib/mockData'
import { useI18n } from '@/lib/i18n'
import { Upload, Search } from 'lucide-react'

export default function DocumentsPage() {
  const { t } = useI18n()
  const [docs, setDocs] = useState(mockDocuments)
  const [search, setSearch] = useState('')
  const inputRef = useRef(null)

  const filtered = docs.filter((d) =>
    d.name.toLowerCase().includes(search.toLowerCase())
  )

  const handleDelete = (id) => setDocs((prev) => prev.filter((d) => d.id !== id))

  const handleUpload = (files) => {
    const newDocs = files.map((f, i) => ({
      id: `new-${Date.now()}-${i}`,
      name: f.name,
      status: 'processing',
      chunks: null,
      size: `${(f.size / 1024 / 1024).toFixed(1)} MB`,
      uploaded: new Date().toISOString().slice(0, 10),
    }))
    setDocs((prev) => [...newDocs, ...prev])
  }

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto px-4 md:px-8 py-7 md:py-10">

        {/* ── Header ── */}
        <div className="flex items-start justify-between mb-7 gap-4">
          <div>
            <h1 className="text-[22px] font-bold text-zinc-900 tracking-tight">
              {t.documentsTitle}
            </h1>
            <p className="text-[13px] text-zinc-400 mt-0.5 hidden sm:block">
              {t.documentsSubtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="
              flex items-center gap-1.5
              bg-zinc-900 text-white
              text-[13px] font-medium
              px-3.5 py-2 rounded-lg
              hover:bg-zinc-700 active:scale-95
              transition-all duration-150 shadow-sm flex-shrink-0
            "
          >
            <Upload className="w-3.5 h-3.5" strokeWidth={2.2} />
            {t.upload}
          </button>

          <input
            ref={inputRef}
            type="file"
            multiple
            className="hidden"
            accept=".pdf,.docx,.md,.txt,.yaml"
            onChange={(e) => handleUpload(Array.from(e.target.files))}
          />
        </div>

        {/* ── Drop zone ── */}
        <div className="mb-6">
          <DocumentUpload onUpload={handleUpload} />
        </div>

        {/* ── Search ── */}
        <div className="relative mb-4">
          <Search
            className="absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-400 pointer-events-none"
            strokeWidth={2}
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchDocuments}
            className="
              w-full pl-10 pr-4 py-2.5
              border border-zinc-200 rounded-xl
              text-[13px] text-zinc-800 bg-white
              placeholder-zinc-400
              focus:outline-none focus:ring-2 focus:ring-zinc-200 focus:border-zinc-400
              transition-all duration-150
            "
          />
        </div>

        {/* ── Table ── */}
        <div className="bg-white border border-zinc-200 rounded-xl p-4 md:p-5">
          <DocumentTable documents={filtered} onDelete={handleDelete} />
        </div>

      </div>
    </AppShell>
  )
}