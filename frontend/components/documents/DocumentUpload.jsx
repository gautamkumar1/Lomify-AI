'use client'
// components/documents/DocumentUpload.jsx

import { useState, useRef } from 'react'
import { useI18n } from '@/lib/i18n'

export default function DocumentUpload({ onUpload }) {
  const { t } = useI18n()
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef(null)

  const handleFiles = (files) => {
    const arr = Array.from(files)
    if (arr.length) onUpload?.(arr)
  }

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
      onDragLeave={(e) => { e.preventDefault(); setDragging(false) }}
      onDrop={(e) => { e.preventDefault(); setDragging(false); handleFiles(e.dataTransfer.files) }}
      onClick={() => inputRef.current?.click()}
      className={`border-2 border-dashed rounded-xl p-8 md:p-12 flex flex-col items-center gap-3 cursor-pointer transition-all select-none ${
        dragging ? 'border-blue-400 bg-blue-50' : 'border-gray-200 bg-gray-50 hover:border-gray-300 hover:bg-gray-100'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        className="hidden"
        accept=".pdf,.docx,.md,.txt,.yaml"
        onChange={(e) => handleFiles(e.target.files)}
      />
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
        <path d="M5 4a2 2 0 012-2h11l7 7v19a2 2 0 01-2 2H7a2 2 0 01-2-2V4z" stroke={dragging ? '#3B82F6' : '#D1D5DB'} strokeWidth="1.6"/>
        <path d="M18 2v7h7" stroke={dragging ? '#3B82F6' : '#D1D5DB'} strokeWidth="1.6" strokeLinejoin="round"/>
        <path d="M11 18h10M11 22h7" stroke={dragging ? '#3B82F6' : '#D1D5DB'} strokeWidth="1.4" strokeLinecap="round"/>
      </svg>
      <div className="text-center">
        <p className="text-sm text-gray-600">
          {t.dragDrop}{' '}
          <span className={`font-medium ${dragging ? 'text-blue-600' : 'text-blue-500'}`}>{t.clickToBrowse}</span>
        </p>
        <p className="text-xs text-gray-400 mt-1">{t.fileTypes}</p>
      </div>
    </div>
  )
}
