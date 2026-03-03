'use client'
// app/documents/page.js

import { useState, useRef } from 'react'
import AppShell from '@/components/layout/AppShell'
import DocumentTable from '@/components/documents/DocumentTable'
import DocumentUpload from '@/components/documents/DocumentUpload'
import { mockDocuments } from '@/lib/mockData'
import { useI18n } from '@/lib/i18n'

export default function DocumentsPage() {
  const { t } = useI18n()
  const [docs, setDocs] = useState(mockDocuments)
  const [search, setSearch] = useState('')
  const inputRef = useRef(null)

  const filtered = docs.filter((d) => d.name.toLowerCase().includes(search.toLowerCase()))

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
      <div className="max-w-5xl mx-auto px-4 md:px-8 py-6 md:py-8">
        <div className="flex items-start justify-between mb-6 gap-3">
          <div>
            <h1 className="text-xl md:text-2xl font-semibold text-gray-900">{t.documentsTitle}</h1>
            <p className="text-sm text-gray-500 mt-1 hidden sm:block">{t.documentsSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex items-center gap-2 bg-blue-600 text-white text-sm font-medium px-3 md:px-4 py-2 md:py-2.5 rounded-lg hover:bg-blue-700 transition-colors shadow-sm active:scale-95 flex-shrink-0"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M7 9V2M4 5l3-3 3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M2 10v2h10v-2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            {t.upload}
          </button>
          <input ref={inputRef} type="file" multiple className="hidden" accept=".pdf,.docx,.md,.txt,.yaml" onChange={(e) => handleUpload(Array.from(e.target.files))} />
        </div>

        <div className="mb-5">
          <DocumentUpload onUpload={handleUpload} />
        </div>

        <div className="relative mb-4">
          <svg width="15" height="15" viewBox="0 0 15 15" fill="none" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
            <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.3"/>
            <path d="M9.5 9.5l3 3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
          </svg>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchDocuments}
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-300 transition-all"
          />
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-4 md:p-5">
          <DocumentTable documents={filtered} onDelete={handleDelete} />
        </div>
      </div>
    </AppShell>
  )
}
