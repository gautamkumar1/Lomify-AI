'use client'
import { UploadIcon } from 'lucide-react'
import { useState, useRef } from 'react'
import { useTranslation } from 'react-i18next'

export default function DocumentUpload({ onUpload }) {
  const { t } = useTranslation()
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
        accept=".pdf,.docx,.md,.txt,.yaml,.png,.jpg,.jpeg,.jfif"
        onChange={(e) => handleFiles(e.target.files)}
      />
      <UploadIcon/>
      <div className="text-center">
        <p className="text-sm text-gray-600">
          {t('dragDrop')}{' '}
          <span className={`font-medium ${dragging ? 'text-blue-600' : 'text-blue-500'}`}>{t('clickToBrowse')}</span>
        </p>
        <p className="text-xs text-gray-400 mt-1">{t('fileTypes')}</p>
      </div>
    </div>
  )
}
